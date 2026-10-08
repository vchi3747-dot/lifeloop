import { useCallback, useEffect, useState } from "react";
import { MessageCircle, Pencil, Plus, ShieldAlert, Trash2, Zap } from "lucide-react";
import { toast } from "sonner";
import { api, type Rule, type RuleInput } from "./api";
import { Button, Card, Field, inputClass, SectionTitle, Toggle } from "./ui";

const TYPE_META: Record<Rule["type"], { label: string; icon: typeof Zap; hint: string }> = {
  moderation: {
    label: "Moderation",
    icon: ShieldAlert,
    hint: "Hide or delete comments matching keywords (runs first)",
  },
  comment_to_dm: {
    label: "Comment → DM",
    icon: Zap,
    hint: "Private reply (DM) when someone comments a keyword — one per comment",
  },
  comment_reply: {
    label: "Comment reply",
    icon: MessageCircle,
    hint: "Public reply under matching comments",
  },
  dm_reply: {
    label: "DM auto-reply",
    icon: MessageCircle,
    hint: "Auto-answer incoming DMs within the 24h window",
  },
};

const MODE_LABELS: Record<Rule["match_mode"], string> = {
  always: "always (match everything)",
  any: "contains any keyword",
  all: "contains all keywords",
  exact: "exactly equals a keyword",
  starts_with: "starts with a keyword",
};

const emptyDraft: RuleInput = {
  name: "",
  type: "comment_reply",
  enabled: true,
  match_mode: "any",
  keywords: [],
  response: "",
  mod_action: null,
  priority: 100,
};

export default function RulesTab() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [draft, setDraft] = useState<RuleInput | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [keywordText, setKeywordText] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api<{ rules: Rule[] }>("/api/rules");
      setRules(data.rules);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load rules");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const startCreate = () => {
    setDraft({ ...emptyDraft });
    setEditingId(null);
    setKeywordText("");
  };

  const startEdit = (rule: Rule) => {
    let keywords: string[] = [];
    try {
      const parsed: unknown = JSON.parse(rule.keywords);
      if (Array.isArray(parsed)) keywords = parsed.map(String);
    } catch {
      keywords = [];
    }
    setDraft({
      name: rule.name,
      type: rule.type,
      enabled: Number(rule.enabled) === 1,
      match_mode: rule.match_mode,
      keywords,
      response: rule.response,
      mod_action: rule.mod_action,
      priority: rule.priority,
    });
    setEditingId(rule.id);
    setKeywordText(keywords.join(", "));
  };

  const save = async () => {
    if (!draft) return;
    const keywords = keywordText
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);
    const payload: RuleInput = { ...draft, keywords };
    setBusy(true);
    try {
      if (editingId === null) {
        await api("/api/rules", { method: "POST", body: JSON.stringify(payload) });
        toast.success("Rule created");
      } else {
        await api(`/api/rules/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
        toast.success("Rule saved");
      }
      setDraft(null);
      setEditingId(null);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (rule: Rule) => {
    if (!confirm(`Delete rule “${rule.name}”?`)) return;
    try {
      await api(`/api/rules/${rule.id}`, { method: "DELETE" });
      toast.success("Rule deleted");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete");
    }
  };

  const toggleEnabled = async (rule: Rule) => {
    const keywords: string[] = (() => {
      try {
        const parsed: unknown = JSON.parse(rule.keywords);
        return Array.isArray(parsed) ? parsed.map(String) : [];
      } catch {
        return [];
      }
    })();
    try {
      await api(`/api/rules/${rule.id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: rule.name,
          type: rule.type,
          enabled: Number(rule.enabled) !== 1,
          match_mode: rule.match_mode,
          keywords,
          response: rule.response,
          mod_action: rule.mod_action,
          priority: rule.priority,
        }),
      });
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to toggle");
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-start justify-between gap-3">
          <SectionTitle hint="Rules run in priority order. For each comment: moderation wins, then comment→DM, then public reply.">
            Automation rules
          </SectionTitle>
          <Button onClick={startCreate} disabled={draft !== null}>
            <Plus className="h-3.5 w-3.5" /> New rule
          </Button>
        </div>

        {rules.length === 0 && draft === null && (
          <p className="py-6 text-center text-xs text-muted-foreground">
            No rules yet. Create one — e.g. comment keyword “LINK” → send the link in DM.
          </p>
        )}

        <div className="space-y-2">
          {rules.map((rule) => {
            const meta = TYPE_META[rule.type];
            const Icon = meta.icon;
            return (
              <div
                key={rule.id}
                className={`rounded-xl border border-border/60 bg-background/40 px-3 py-2.5 ${Number(rule.enabled) === 1 ? "" : "opacity-50"}`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-ambient-dim p-1.5 text-ambient">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="rounded-full border border-border px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wider text-muted-foreground">
                    {meta.label}
                  </span>
                  <span className="text-sm font-semibold">{rule.name}</span>
                  <span className="text-[0.65rem] text-muted-foreground">prio {rule.priority}</span>
                  <div className="ml-auto flex items-center gap-2">
                    <Toggle
                      checked={Number(rule.enabled) === 1}
                      onChange={() => void toggleEnabled(rule)}
                      label={`Enable ${rule.name}`}
                    />
                    <button
                      onClick={() => startEdit(rule)}
                      className="rounded-md border border-border p-1.5 text-muted-foreground hover:text-foreground"
                      aria-label="Edit rule"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => void remove(rule)}
                      className="rounded-md border border-border p-1.5 text-muted-foreground hover:text-destructive"
                      aria-label="Delete rule"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="mt-1.5 pl-8 text-xs text-muted-foreground">
                  <span className="text-muted-foreground/80">{MODE_LABELS[rule.match_mode]}</span>
                  {(() => {
                    try {
                      const parsed: unknown = JSON.parse(rule.keywords);
                      if (Array.isArray(parsed) && parsed.length > 0) {
                        return (
                          <span>
                            {" · "}
                            {parsed.map(String).map((k) => (
                              <span
                                key={k}
                                className="mr-1 rounded bg-panel px-1.5 py-0.5 text-[0.65rem] text-foreground/80"
                              >
                                {k}
                              </span>
                            ))}
                          </span>
                        );
                      }
                    } catch {
                      /* ignore */
                    }
                    return null;
                  })()}
                  {rule.response && (
                    <p className="mt-1 truncate font-mono text-[0.65rem] text-muted-foreground/70">
                      {rule.type === "moderation"
                        ? `action: ${rule.mod_action ?? "hide"}`
                        : rule.response}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {draft && (
        <Card>
          <SectionTitle hint={TYPE_META[draft.type].hint}>
            {editingId === null ? "New rule" : "Edit rule"}
          </SectionTitle>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name">
              <input
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder='e.g. "Send pricing PDF"'
                className={inputClass}
              />
            </Field>
            <Field label="Type">
              <select
                value={draft.type}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    type: e.target.value as Rule["type"],
                    mod_action:
                      e.target.value === "moderation" ? (draft.mod_action ?? "hide") : null,
                  })
                }
                className={inputClass}
              >
                {Object.entries(TYPE_META).map(([value, meta]) => (
                  <option key={value} value={value}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Match mode">
              <select
                value={draft.match_mode}
                onChange={(e) =>
                  setDraft({ ...draft, match_mode: e.target.value as Rule["match_mode"] })
                }
                className={inputClass}
              >
                {Object.entries(MODE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label="Keywords"
              hint="Comma-separated. Case-insensitive. Ignored when mode is “always”."
            >
              <input
                value={keywordText}
                onChange={(e) => setKeywordText(e.target.value)}
                placeholder="link, pdf, pricing"
                className={inputClass}
              />
            </Field>

            {draft.type === "moderation" ? (
              <Field label="Action when matched">
                <select
                  value={draft.mod_action ?? "hide"}
                  onChange={(e) =>
                    setDraft({ ...draft, mod_action: e.target.value as "hide" | "delete" })
                  }
                  className={inputClass}
                >
                  <option value="hide">Hide comment</option>
                  <option value="delete">Delete comment</option>
                </select>
              </Field>
            ) : (
              <Field
                label="Reply message"
                hint="Placeholders: {username} {text} {comment_id} {media_id}"
                className="sm:col-span-2"
              >
                <textarea
                  value={draft.response}
                  onChange={(e) => setDraft({ ...draft, response: e.target.value })}
                  rows={3}
                  placeholder={
                    draft.type === "comment_to_dm"
                      ? "Here's the link you asked for: https://…"
                      : "Thanks @{username}! 🙌"
                  }
                  className={`${inputClass} resize-y`}
                />
              </Field>
            )}

            <Field label="Priority" hint="Lower runs first (1–1000).">
              <input
                type="number"
                min={1}
                max={1000}
                value={draft.priority}
                onChange={(e) => setDraft({ ...draft, priority: Number(e.target.value) })}
                className={inputClass}
              />
            </Field>
            <div className="flex items-end gap-2 pb-1">
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <Toggle
                  checked={draft.enabled}
                  onChange={(v) => setDraft({ ...draft, enabled: v })}
                  label="Enabled"
                />
                Enabled
              </label>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <Button onClick={() => void save()} disabled={busy || !draft.name.trim()}>
              {busy ? "Saving…" : editingId === null ? "Create rule" : "Save changes"}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setDraft(null);
                setEditingId(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
