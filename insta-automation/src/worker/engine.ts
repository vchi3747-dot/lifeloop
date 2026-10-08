import { getSettings, isDuplicateEvent, listRules, logEvent } from "./db";
import * as ig from "./instagram";
import type { Env, Inbound, ProcessResult, Rule, ResolvedSettings, RuleType } from "./types";

/** Extract the keyword list from a rule's JSON column. */
function keywordsOf(rule: Rule): string[] {
  try {
    const parsed: unknown = JSON.parse(rule.keywords);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

/** Does the inbound text satisfy this rule's match mode? */
export function matchesRule(rule: Rule, text: string): boolean {
  if (rule.match_mode === "always") return true;
  const keywords = keywordsOf(rule)
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);
  if (keywords.length === 0) return false;
  const t = (text ?? "").toLowerCase().trim();
  switch (rule.match_mode) {
    case "any":
      return keywords.some((k) => t.includes(k));
    case "all":
      return keywords.every((k) => t.includes(k));
    case "exact":
      return keywords.includes(t);
    case "starts_with":
      return keywords.some((k) => t.startsWith(k));
    default:
      return false;
  }
}

/** Fill {username} {text} placeholders in a reply template. */
export function renderTemplate(
  template: string,
  ctx: { username: string; text: string; comment_id?: string; media_id?: string },
): string {
  return template.replace(/\{(\w+)\}/g, (_m, key: string) => {
    const value = (ctx as Record<string, string | undefined>)[key];
    return value ?? "";
  });
}

interface EventMeta {
  kind: "comment" | "message";
  dedupeKey: string;
  actor: string;
  targetId: string;
  text: string;
}

/**
 * Executes one matched rule: honors dry-run mode, calls the Graph API,
 * and always writes an event-log row (unique per dedupe key).
 */
async function perform(
  env: Env,
  settings: ResolvedSettings,
  rule: Rule,
  meta: EventMeta,
  action: string,
  exec: () => Promise<ig.GraphResult>,
): Promise<ProcessResult> {
  let status: ProcessResult["status"];
  let detail: string;

  if (settings.mode !== "live") {
    status = "dry_run";
    detail = "dry-run mode — no API call made";
  } else if (!settings.access_token) {
    status = "dry_run";
    detail = "live mode but no access token configured";
  } else {
    const res = await exec();
    if (res.ok) {
      status = "matched";
      detail = `Graph API ${action} OK`;
    } else {
      status = "error";
      detail = res.error ?? "unknown Graph API error";
    }
  }

  await logEvent(env, {
    dedupeKey: meta.dedupeKey,
    kind: meta.kind,
    status,
    ruleId: rule.id,
    ruleName: rule.name,
    action,
    actor: meta.actor,
    targetId: meta.targetId,
    text: meta.text,
    detail,
  });

  return { status, action, ruleId: rule.id, ruleName: rule.name, detail };
}

async function logNoMatch(env: Env, meta: EventMeta): Promise<ProcessResult> {
  await logEvent(env, {
    dedupeKey: meta.dedupeKey,
    kind: meta.kind,
    status: "unmatched",
    action: "none",
    actor: meta.actor,
    targetId: meta.targetId,
    text: meta.text,
    detail: "no rule matched",
  });
  return { status: "unmatched", action: "none" };
}

async function logIgnored(env: Env, meta: EventMeta, detail: string): Promise<ProcessResult> {
  await logEvent(env, {
    dedupeKey: meta.dedupeKey,
    kind: meta.kind,
    status: "ignored",
    action: "none",
    actor: meta.actor,
    targetId: meta.targetId,
    text: meta.text,
    detail,
  });
  return { status: "ignored", action: "none", detail };
}

/** First enabled rule of `type`, in priority order, that matches the text. */
function pickRule(rules: Rule[], type: RuleType, text: string): Rule | undefined {
  return rules.find((r) => r.type === type && Number(r.enabled) === 1 && matchesRule(r, text));
}

/**
 * Comment pipeline. Precedence: moderation → comment_to_dm → comment_reply,
 * at most one action per comment.
 */
export async function processComment(
  env: Env,
  ev: Extract<Inbound, { kind: "comment" }>,
  opts: { dedupeKey?: string } = {},
): Promise<ProcessResult> {
  const dedupeKey = opts.dedupeKey ?? `comment:${ev.commentId}`;
  if (await isDuplicateEvent(env, dedupeKey)) {
    return { status: "ignored", action: "none", detail: "duplicate delivery", duplicate: true };
  }

  const settings = await getSettings(env);
  const rules = await listRules(env);
  const meta: EventMeta = {
    kind: "comment",
    dedupeKey,
    actor: ev.fromUsername || ev.fromId || "unknown",
    targetId: ev.commentId,
    text: ev.text ?? "",
  };
  const ctx = {
    username: ev.fromUsername || "there",
    text: ev.text ?? "",
    comment_id: ev.commentId,
    media_id: ev.mediaId,
  };

  // 1) Moderation wins: never reply to a comment we are hiding/deleting.
  const moderation = pickRule(rules, "moderation", ev.text);
  if (moderation) {
    const action = moderation.mod_action === "delete" ? "delete" : "hide";
    return perform(env, settings, moderation, meta, action, () =>
      action === "delete"
        ? ig.deleteComment(settings, ev.commentId)
        : ig.hideComment(settings, ev.commentId),
    );
  }

  // 2) Comment → DM funnel (private reply).
  const toDm = pickRule(rules, "comment_to_dm", ev.text);
  if (toDm) {
    const message = ig.truncateMessage(renderTemplate(toDm.response, ctx));
    return perform(env, settings, toDm, meta, "private_reply", () =>
      ig.privateReply(settings, ev.commentId, message),
    );
  }

  // 3) Public comment reply.
  const reply = pickRule(rules, "comment_reply", ev.text);
  if (reply) {
    const message = ig.truncateMessage(renderTemplate(reply.response, ctx));
    return perform(env, settings, reply, meta, "reply_comment", () =>
      ig.replyToComment(settings, ev.commentId, message),
    );
  }

  return logNoMatch(env, meta);
}

/** DM pipeline: first matching dm_reply rule sends a message back. */
export async function processMessage(
  env: Env,
  ev: Extract<Inbound, { kind: "message" }>,
  opts: { dedupeKey?: string } = {},
): Promise<ProcessResult> {
  const dedupeKey = opts.dedupeKey ?? `message:${ev.mid}`;
  if (await isDuplicateEvent(env, dedupeKey)) {
    return { status: "ignored", action: "none", detail: "duplicate delivery", duplicate: true };
  }

  const meta: EventMeta = {
    kind: "message",
    dedupeKey,
    actor: ev.senderId,
    targetId: ev.mid,
    text: ev.text ?? "",
  };

  if (ev.isEcho) return logIgnored(env, meta, "outgoing echo — not an inbound message");
  if (ev.isDeleted) return logIgnored(env, meta, "message was deleted");
  if (!ev.text?.trim()) {
    return logIgnored(
      env,
      meta,
      ev.hasAttachments ? "media message without text — no keywords to match" : "empty message",
    );
  }

  const settings = await getSettings(env);
  const rules = await listRules(env);
  const rule = pickRule(rules, "dm_reply", ev.text);
  if (!rule) return logNoMatch(env, meta);

  const message = ig.truncateMessage(
    renderTemplate(rule.response, { username: ev.senderId, text: ev.text }),
  );
  return perform(env, settings, rule, meta, "send_dm", () =>
    ig.sendDm(settings, ev.senderId, message),
  );
}
