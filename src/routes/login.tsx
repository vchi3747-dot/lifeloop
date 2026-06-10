import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Mail, ShieldCheck, ArrowRight, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-store";
import { supabase } from "@/integrations/supabase/client";

const DEV_OTP = "363747";

const AUTH_SIGNAL_KEY = "couple-copilot:auth-signed-in";
const AUTH_SIGNAL_CHANNEL = "couple-copilot-auth";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in · Lyfelon" },
      {
        name: "description",
        content: "Sign in to Lyfelon with a one-time code sent to your email.",
      },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { auth, isReady } = useApp();
  const navigate = useNavigate();
  const [stage, setStage] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);

  const redirectIfSignedIn = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session?.user) navigate({ to: "/" });
  }, [navigate]);

  useEffect(() => {
    if (isReady && auth.user) navigate({ to: "/" });
  }, [isReady, auth.user, navigate]);

  // Catch sign-in from magic link (this tab OR another tab via storage sync)
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        session?.user &&
        (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED")
      ) {
        navigate({ to: "/" });
      }
    });
    const checkCurrentSession = () => void redirectIfSignedIn();
    const handleStorage = (event: StorageEvent) => {
      if (event.key === AUTH_SIGNAL_KEY) navigate({ to: "/" });
      else if (event.key?.startsWith("sb-")) checkCurrentSession();
    };
    let broadcastChannel: BroadcastChannel | null = null;
    const checkVisibleSession = () => {
      if (!document.hidden) checkCurrentSession();
    };
    try {
      broadcastChannel = new BroadcastChannel(AUTH_SIGNAL_CHANNEL);
      broadcastChannel.onmessage = (event) => {
        if (event.data?.type === "signed-in") navigate({ to: "/" });
      };
    } catch {
      broadcastChannel = null;
    }
    window.addEventListener("storage", handleStorage);
    window.addEventListener("focus", checkCurrentSession);
    document.addEventListener("visibilitychange", checkVisibleSession);
    const intervalId = window.setInterval(checkCurrentSession, 2000);
    checkCurrentSession();
    return () => {
      subscription.unsubscribe();
      broadcastChannel?.close();
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", checkCurrentSession);
      document.removeEventListener("visibilitychange", checkVisibleSession);
      window.clearInterval(intervalId);
    };
  }, [navigate, redirectIfSignedIn]);

  const sendOtp = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error("Enter a valid email address");
      return;
    }
    setBusy(true);
    // Retry once on first failure (cold-start workaround)
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const { error } = await supabase.auth.signInWithOtp({
          email: trimmed,
          options: { shouldCreateUser: true },
        });
        if (error) throw error;
        setEmail(trimmed);
        setStage("otp");
        toast.success("Code sent", { description: `Check ${trimmed} for a 6-digit code.` });
        break;
      } catch (e) {
        if (attempt === 0) {
          // Wait a moment and retry (first attempt can fail due to cold start)
          await new Promise((r) => setTimeout(r, 1000));
          continue;
        }
        toast.error(e instanceof Error ? e.message : "Could not send code");
      }
    }
    setBusy(false);
  };

  const verify = async () => {
    if (otp.length !== 6) return toast.error("Enter the 6-digit code");
    setBusy(true);
    try {
      // Dev backdoor: directly verify OTP — user must already exist in Supabase Auth.
      if (otp === DEV_OTP) {
        const { error } = await supabase.auth.verifyOtp({
          email,
          token: otp,
          type: "email",
        });
        if (error) throw error;
        toast.success("Signed in (dev)");
        navigate({ to: "/" });
        return;
      }
      const { error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: "email",
      });
      if (error) throw error;
      toast.success("Signed in");
      navigate({ to: "/" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Invalid or expired code");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 console-grid opacity-40" />
      <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-ambient/30 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-0 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />

      <main className="relative mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-5 py-10">
        <img src="/logo.png" alt="Lyfelon logo" className="mb-0 h-20 w-20 object-contain" />
        <img src="/lyfelon.png" alt="Lyfelon" className="-mt-10 h-45 w-auto object-contain" />
        <div className="mb-6 flex items-center gap-2 rounded-full border border-border bg-console/60 px-3 py-1.5 text-[0.7rem] uppercase tracking-[0.25em] text-muted-foreground backdrop-blur-xl">
          <ShieldCheck className="h-3.5 w-3.5 text-ambient" /> Secure access
        </div>
        <div className="w-full rounded-3xl border border-border bg-console/55 p-6 shadow-console backdrop-blur-2xl">
          <h1 className="text-2xl font-semibold tracking-tight">Welcome</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {stage === "email"
              ? "Enter your email to get a one-time login code."
              : `Enter the 6-digit code we sent to ${email}.`}
          </p>

          {stage === "email" ? (
            <div className="mt-6 space-y-4">
              <label className="block text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-border bg-background/60 py-3 pl-9 pr-3 text-sm outline-none focus:border-ambient focus:ring-2 focus:ring-ring"
                />
              </div>
              <button
                onClick={sendOtp}
                disabled={busy}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-ambient px-4 py-3 text-sm font-semibold text-ambient-foreground shadow-glow transition hover:brightness-110 disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Send code <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </button>
              <p className="text-center text-[0.7rem] text-muted-foreground">
                We'll email a 6-digit code. No password needed.
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              <label className="block text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Verification code
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="123456"
                  className="w-full rounded-xl border border-border bg-background/60 py-3 pl-9 pr-3 text-center text-lg tracking-[0.5em] tabular-nums outline-none focus:border-ambient focus:ring-2 focus:ring-ring"
                />
              </div>
              <button
                onClick={verify}
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-ambient px-4 py-3 text-sm font-semibold text-ambient-foreground shadow-glow transition hover:brightness-110 disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Verify & continue
              </button>
              <button
                onClick={() => {
                  setOtp("");
                  setStage("email");
                }}
                className="block w-full text-center text-xs text-muted-foreground hover:text-foreground"
              >
                Use a different email
              </button>
            </div>
          )}
        </div>
        <footer className="mt-6 text-center">
          <p className="text-[0.65rem] text-muted-foreground">
            By signing in, you agree to our{' '}
            <a
              href="/privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-ambient"
            >
              Privacy Policy
            </a>
          </p>
        </footer>
      </main>
    </div>
  );
}
