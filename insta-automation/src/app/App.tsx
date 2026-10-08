import { useCallback, useEffect, useState } from "react";
import { Bot, Instagram, ListChecks, LogOut, Radio, Settings as SettingsIcon } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError, type StatusInfo } from "./api";
import { Button, inputClass } from "./ui";
import EventsTab from "./EventsTab";
import RulesTab from "./RulesTab";
import SettingsTab from "./SettingsTab";

type Tab = "events" | "rules" | "settings";

type Me =
  | { ok: true; subject: "admin" }
  | {
      ok: true;
      subject: "user";
      user: { id: number; ig_user_id: string; username: string; token_expires_at: string | null };
    };

const AUTH_ERRORS: Record<string, string> = {
  denied: "Instagram authorization was cancelled.",
  not_configured: "Instagram login is not configured yet (set the App ID in Settings).",
  no_session_secret: "SESSION_SECRET Worker secret is not set.",
  state_mismatch: "Login session expired — please try again.",
  missing_params: "Instagram didn't return an authorization code — try again.",
  exchange_failed: "Token exchange with Instagram failed — check the App ID/secret.",
  profile_failed: "Could not read the Instagram profile — check token permissions.",
};

const TABS: Array<{ id: Tab; label: string; icon: typeof Radio }> = [
  { id: "events", label: "Events", icon: Radio },
  { id: "rules", label: "Rules", icon: ListChecks },
  { id: "settings", label: "Settings", icon: SettingsIcon },
];

export default function App() {
  const [me, setMe] = useState<Me | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    // Surface OAuth failures from /auth/callback's redirect.
    const params = new URLSearchParams(window.location.search);
    const err = params.get("auth_error");
    if (err) {
      toast.error(AUTH_ERRORS[err] ?? `Instagram login failed (${err}).`);
      params.delete("auth_error");
      const qs = params.toString();
      window.history.replaceState({}, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
    }
  }, []);

  // Re-fetch the session — called on mount, after password login, and on logout.
  const refreshMe = useCallback(async () => {
    try {
      setMe(await api<Me>("/api/me"));
    } catch {
      setMe(null);
    } finally {
      setChecked(true);
    }
  }, []);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  if (!checked) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }
  if (!me) return <LoginView onAuthed={() => void refreshMe()} />;
  if (me.subject === "admin") return <Shell onLogout={() => setMe(null)} />;
  return <ConnectedView me={me} onLogout={() => setMe(null)} />;
}

/** Shown to Instagram-connected (non-admin) users — Phase 2 builds the media gallery here. */
function ConnectedView({
  me,
  onLogout,
}: {
  me: Extract<Me, { subject: "user" }>;
  onLogout: () => void;
}) {
  const logout = async () => {
    try {
      await api("/api/logout", { method: "POST" });
    } finally {
      onLogout();
    }
  };
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="pointer-events-none absolute inset-0 console-grid opacity-30" />
      <div className="glass relative w-full max-w-sm rounded-2xl p-6 shadow-console">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="rounded-xl bg-ambient-dim p-2 text-ambient">
            <Instagram className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-base font-semibold tracking-tight">@{me.user.username}</h1>
            <p className="text-[0.7rem] uppercase tracking-[0.2em] text-muted-foreground">
              Account connected
            </p>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Your Instagram account is linked. The reels/posts gallery and per-post automation toggles
          arrive next — rules and events remain admin-only for now.
        </p>
        <div className="mt-4 flex items-center justify-between">
          <span className="text-[0.65rem] text-muted-foreground">
            Token{" "}
            {me.user.token_expires_at
              ? `expires ${me.user.token_expires_at.slice(0, 10)}`
              : "stored"}
          </span>
          <Button variant="ghost" onClick={() => void logout()}>
            <LogOut className="h-3.5 w-3.5" /> Logout
          </Button>
        </div>
      </div>
    </div>
  );
}

function LoginView({ onAuthed }: { onAuthed: () => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await api("/api/login", { method: "POST", body: JSON.stringify({ password }) });
      onAuthed();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Login failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="pointer-events-none absolute inset-0 console-grid opacity-30" />
      <div className="glass relative w-full max-w-sm rounded-2xl p-6 shadow-console">
        <div className="mb-5 flex items-center gap-2.5">
          <span className="rounded-xl bg-ambient-dim p-2 text-ambient">
            <Bot className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-base font-semibold tracking-tight">Insta Automation</h1>
            <p className="text-[0.7rem] uppercase tracking-[0.2em] text-muted-foreground">
              Lyfelon · admin console
            </p>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
          className="space-y-3"
        >
          <input
            type="password"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Admin password"
            className={inputClass}
          />
          <Button type="submit" disabled={busy || !password} className="w-full">
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>
        <div className="relative my-4 flex items-center gap-3 text-[0.6rem] uppercase tracking-widest text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          or
          <span className="h-px flex-1 bg-border" />
        </div>
        <Button
          variant="outline"
          className="w-full"
          onClick={() => {
            window.location.href = "/auth/instagram";
          }}
        >
          <Instagram className="h-4 w-4" /> Continue with Instagram
        </Button>
        <p className="mt-4 text-[0.7rem] leading-relaxed text-muted-foreground">
          Instagram connects your account for automation; the admin password (
          <code className="text-ambient">ADMIN_PASSWORD</code> Worker secret) opens the full console
          — see README for setup.
        </p>
      </div>
    </div>
  );
}

function Shell({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<Tab>("events");
  const [status, setStatus] = useState<StatusInfo | null>(null);

  const refreshStatus = useCallback(() => {
    api<StatusInfo>("/api/status")
      .then(setStatus)
      .catch(() => setStatus(null));
  }, []);

  useEffect(refreshStatus, [refreshStatus, tab]);

  const logout = async () => {
    try {
      await api("/api/logout", { method: "POST" });
    } finally {
      onLogout();
    }
  };

  return (
    <div className="relative min-h-screen">
      <div className="pointer-events-none absolute inset-0 console-grid opacity-30" />

      <header className="relative border-b border-border/60 bg-console/50 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="rounded-xl bg-ambient-dim p-2 text-ambient">
              <Bot className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold tracking-tight">Insta Automation</h1>
              <p className="truncate text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">
                {status ? status.graph_host : "…"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {status && (
              <span
                className={`rounded-full border px-2.5 py-1 text-[0.6rem] font-bold uppercase tracking-wider ${
                  status.mode === "live"
                    ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                    : "border-amber-400/40 bg-amber-400/10 text-amber-300"
                }`}
              >
                {status.mode === "live" ? "● live" : "◌ dry-run"}
              </span>
            )}
            <Button variant="ghost" onClick={() => void logout()}>
              <LogOut className="h-3.5 w-3.5" /> Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-5xl px-4 pb-16">
        <div className="mt-4 flex gap-1.5">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                tab === id
                  ? "bg-ambient text-ambient-foreground shadow-glow"
                  : "border border-border bg-console/50 text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>

        <div className="mt-5">
          {tab === "events" && <EventsTab />}
          {tab === "rules" && <RulesTab />}
          {tab === "settings" && <SettingsTab status={status} onStatusChange={refreshStatus} />}
        </div>
      </main>
    </div>
  );
}
