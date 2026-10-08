import { useEffect, useState } from "react";
import { Activity, Link2, Plug, Radio } from "lucide-react";
import { toast } from "sonner";
import { api, type SettingsInfo, type StatusInfo } from "./api";
import { Button, Card, CopyButton, Field, inputClass, SectionTitle, Toggle } from "./ui";

export default function SettingsTab({
  status,
  onStatusChange,
}: {
  status: StatusInfo | null;
  onStatusChange: () => void;
}) {
  const [settings, setSettings] = useState<SettingsInfo | null>(null);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [subInfo, setSubInfo] = useState<string | null>(null);

  // Write-only fields: user types a new value to replace the stored one.
  const [accessToken, setAccessToken] = useState("");
  const [appSecret, setAppSecret] = useState("");

  const load = async () => {
    try {
      setSettings(await api<SettingsInfo>("/api/settings"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load settings");
    }
  };

  // Load once on mount.
  useEffect(() => {
    void load();
  }, []);

  const patch = (p: Partial<SettingsInfo>) => setSettings((s) => (s ? { ...s, ...p } : s));

  const save = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      const payload: Record<string, string> = {
        app_id: settings.app_id.trim(),
        ig_user_id: settings.ig_user_id,
        verify_token: settings.verify_token,
        graph_host: settings.graph_host,
        api_version: settings.api_version,
        mode: settings.mode,
      };
      if (accessToken.trim()) payload.access_token = accessToken.trim();
      if (appSecret.trim()) payload.app_secret = appSecret.trim();
      const next = await api<SettingsInfo>("/api/settings", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setSettings(next);
      setAccessToken("");
      setAppSecret("");
      toast.success("Settings saved");
      onStatusChange();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const testConnection = async () => {
    setTesting(true);
    try {
      const res = await api<{
        ok: boolean;
        json?: { id?: string; username?: string; account_type?: string };
        error?: string;
      }>("/api/settings/test", { method: "POST" });
      if (res.ok && res.json) {
        toast.success(
          `Connected as @${res.json.username ?? "?"} (${res.json.account_type ?? "unknown"})`,
          {
            description: `ID ${res.json.id ?? "?"}`,
          },
        );
      } else {
        toast.error(res.error ?? "Connection test failed");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Connection test failed");
    } finally {
      setTesting(false);
    }
  };

  const subscribe = async () => {
    setSubscribing(true);
    try {
      const res = await api<{ ok: boolean; json?: unknown; error?: string }>(
        "/api/settings/subscribe",
        {
          method: "POST",
        },
      );
      if (res.ok) {
        toast.success("Subscribed to comments + messages webhooks");
        setSubInfo(JSON.stringify(res.json));
      } else {
        toast.error(res.error ?? "Subscription failed");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Subscription failed");
    } finally {
      setSubscribing(false);
    }
  };

  const checkSubscription = async () => {
    try {
      const res = await api<{ ok: boolean; json?: unknown; error?: string }>(
        "/api/settings/subscription",
      );
      if (res.ok) {
        setSubInfo(JSON.stringify(res.json));
        toast.success("Subscription status updated");
      } else {
        toast.error(res.error ?? "Could not read subscription");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not read subscription");
    }
  };

  const generateVerifyToken = () => {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    patch({ verify_token: [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("") });
  };

  if (!settings) {
    return (
      <Card>
        <p className="text-xs text-muted-foreground">Loading settings…</p>
      </Card>
    );
  }

  const webhookUrl = status?.webhook_url ?? `${window.location.origin}/webhook`;

  return (
    <div className="space-y-4">
      {/* Mode */}
      <Card>
        <SectionTitle hint="Dry-run logs what WOULD happen without calling Instagram. Flip to live once your webhook is verified and tokens work.">
          <span className="inline-flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5" /> Execution mode
          </span>
        </SectionTitle>
        <div className="flex items-center justify-between rounded-xl border border-border/60 bg-background/40 px-3 py-3">
          <div>
            <p className="text-sm font-semibold">
              {settings.mode === "live"
                ? "Live — actions are sent to Instagram"
                : "Dry-run — no API calls"}
            </p>
            <p className="text-[0.7rem] text-muted-foreground">
              {settings.mode === "live"
                ? "Rules will reply, DM, hide and delete for real."
                : "Everything is logged only. Safe for testing rules."}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              {settings.mode === "live" ? "Live" : "Dry-run"}
            </span>
            <Toggle
              checked={settings.mode === "live"}
              onChange={(v) => patch({ mode: v ? "live" : "dry_run" })}
              label="Live mode"
            />
          </div>
        </div>
        {settings.mode === "live" && !settings.access_token_set && (
          <p className="mt-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            Live mode is on but no access token is set — actions will log as errors until you save
            one.
          </p>
        )}
      </Card>

      {/* Webhook */}
      <Card>
        <SectionTitle hint="Meta calls this endpoint. Paste it in your Meta App Dashboard → Webhooks → Callback URL.">
          <span className="inline-flex items-center gap-1.5">
            <Link2 className="h-3.5 w-3.5" /> Webhook endpoint
          </span>
        </SectionTitle>
        <div className="flex flex-wrap items-center gap-2">
          <code className="min-w-0 flex-1 truncate rounded-lg border border-border/60 bg-background/50 px-3 py-2 text-xs">
            {webhookUrl}
          </code>
          <CopyButton value={webhookUrl} label="Copy URL" />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field
            label="Verify token"
            hint="Any secret string you invent. Must match the Meta dashboard."
          >
            <div className="flex gap-2">
              <input
                value={settings.verify_token}
                onChange={(e) => patch({ verify_token: e.target.value })}
                placeholder="e.g. lyfelon-ig-verify-2026"
                className={inputClass}
              />
              <Button variant="outline" onClick={generateVerifyToken}>
                Generate
              </Button>
            </div>
          </Field>
          <div className="flex items-end gap-2">
            <Button onClick={subscribe} disabled={subscribing}>
              <Radio className="h-3.5 w-3.5" />{" "}
              {subscribing ? "Subscribing…" : "Subscribe comments + messages"}
            </Button>
            <Button variant="outline" onClick={() => void checkSubscription()}>
              Check status
            </Button>
          </div>
        </div>
        {subInfo && (
          <pre className="mt-2 max-h-32 overflow-auto rounded-lg border border-border/60 bg-background/50 p-2 text-[0.65rem] text-muted-foreground">
            {subInfo}
          </pre>
        )}
      </Card>

      {/* Meta credentials */}
      <Card>
        <SectionTitle hint="From developers.facebook.com → your app. Secrets can also be set as Worker secrets (META_ACCESS_TOKEN / META_APP_SECRET), which always win.">
          <span className="inline-flex items-center gap-1.5">
            <Plug className="h-3.5 w-3.5" /> Meta credentials
          </span>
        </SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Instagram App ID"
            hint="Meta App Dashboard → Instagram → Settings. Enables the 'Continue with Instagram' login button."
          >
            <input
              value={settings.app_id}
              onChange={(e) => patch({ app_id: e.target.value.trim() })}
              placeholder="123456789012345"
              className={inputClass}
            />
          </Field>
          <Field label="Instagram User ID" hint="Your professional account's numeric ID (GET /me).">
            <input
              value={settings.ig_user_id}
              onChange={(e) => patch({ ig_user_id: e.target.value.trim() })}
              placeholder="17841400000000000"
              className={inputClass}
            />
          </Field>
          <Field
            label="Graph host + version"
            hint="graph.instagram.com (Instagram Login) or graph.facebook.com (Facebook Login)."
          >
            <div className="flex gap-2">
              <select
                value={settings.graph_host}
                onChange={(e) => patch({ graph_host: e.target.value })}
                className={inputClass}
              >
                <option value="graph.instagram.com">graph.instagram.com</option>
                <option value="graph.facebook.com">graph.facebook.com</option>
              </select>
              <input
                value={settings.api_version}
                onChange={(e) => patch({ api_version: e.target.value.trim() })}
                placeholder="v25.0"
                className={`${inputClass} w-24`}
              />
            </div>
          </Field>
          <Field
            label="Access token"
            hint={
              settings.access_token_set
                ? `Stored (${settings.access_token_source}): ${settings.access_token_preview} — type to replace`
                : "Long-lived Instagram user token"
            }
          >
            <input
              type="password"
              value={accessToken}
              onChange={(e) => setAccessToken(e.target.value)}
              placeholder={settings.access_token_set ? "•••••••• (leave blank to keep)" : "EAAB…"}
              autoComplete="off"
              className={inputClass}
            />
          </Field>
          <Field
            label="App secret"
            hint={
              settings.app_secret_set
                ? `Stored (${settings.app_secret_source}): ${settings.app_secret_preview} — type to replace`
                : "Used to verify webhook signatures (App Dashboard → Basic)"
            }
          >
            <input
              type="password"
              value={appSecret}
              onChange={(e) => setAppSecret(e.target.value)}
              placeholder={settings.app_secret_set ? "•••••••• (leave blank to keep)" : "abcdef…"}
              autoComplete="off"
              className={inputClass}
            />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => void save()} disabled={saving}>
            {saving ? "Saving…" : "Save settings"}
          </Button>
          <Button variant="outline" onClick={() => void testConnection()} disabled={testing}>
            {testing ? "Testing…" : "Test connection"}
          </Button>
        </div>
      </Card>

      {/* Setup checklist */}
      <Card>
        <SectionTitle hint="Full walkthrough in insta-automation/README.md">
          Setup checklist
        </SectionTitle>
        <ol className="space-y-1.5 text-xs text-muted-foreground">
          <Check done={!!settings.app_id} text="App ID saved ('Continue with Instagram' login)" />
          <Check done={!!settings.verify_token} text="Verify token set (this page)" />
          <Check done={settings.app_secret_set} text="App secret saved (webhook signature)" />
          <Check done={!!settings.ig_user_id} text="Instagram User ID saved" />
          <Check done={settings.access_token_set} text="Access token saved" />
          <Check done={!!status?.has_token} text="Connection tested OK (button above)" />
          <Check
            done={false}
            text="Callback URL + verify token entered in Meta App Dashboard → Webhooks"
          />
          <Check done={false} text="Webhook fields comments + messages subscribed (button above)" />
          <Check done={status?.mode === "live"} text="Mode switched to live" />
        </ol>
      </Card>
    </div>
  );
}

function Check({ done, text }: { done: boolean; text: string }) {
  return (
    <li className="flex items-center gap-2">
      <span
        className={`inline-flex h-4 w-4 items-center justify-center rounded-full border text-[0.6rem] font-bold ${
          done
            ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-300"
            : "border-border text-muted-foreground"
        }`}
      >
        {done ? "✓" : "·"}
      </span>
      <span className={done ? "text-foreground/80" : ""}>{text}</span>
    </li>
  );
}
