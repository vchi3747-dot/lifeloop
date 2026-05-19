import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Phone, ShieldCheck, ArrowRight, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-store";
import { normalizePhone, signInOrUpWithPhone } from "@/lib/auth";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in · Couple Copilot" },
      { name: "description", content: "Sign in to Couple Copilot with your mobile number." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { auth, isReady } = useApp();
  const navigate = useNavigate();
  const [stage, setStage] = useState<"phone" | "otp">("phone");
  const [country, setCountry] = useState("+91");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [sentOtp, setSentOtp] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isReady && auth.user) navigate({ to: "/" });
  }, [isReady, auth.user, navigate]);

  const sendOtp = () => {
    if (phone.replace(/\D/g, "").length < 7) {
      toast.error("Enter a valid mobile number");
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setSentOtp(code);
    setStage("otp");
    toast.success(`OTP sent to ${country} ${phone}`, { description: `Demo code: ${code}` });
  };

  const verify = async () => {
    if (otp.length !== 6) return toast.error("Enter the 6-digit code");
    if (sentOtp && otp !== sentOtp) return toast.error("Incorrect OTP");
    setBusy(true);
    try {
      const normalized = normalizePhone(country, phone);
      await signInOrUpWithPhone(normalized);
      toast.success("Signed in");
      navigate({ to: "/" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Sign-in failed");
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
        <div className="mb-6 flex items-center gap-2 rounded-full border border-border bg-console/60 px-3 py-1.5 text-[0.7rem] uppercase tracking-[0.25em] text-muted-foreground backdrop-blur-xl">
          <ShieldCheck className="h-3.5 w-3.5 text-ambient" /> Secure access
        </div>
        <div className="w-full rounded-3xl border border-border bg-console/55 p-6 shadow-console backdrop-blur-2xl">
          <h1 className="text-2xl font-semibold tracking-tight">Welcome</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {stage === "phone" ? "Sign in with your mobile number to continue." : "Enter the 6-digit code we just sent."}
          </p>

          {stage === "phone" ? (
            <div className="mt-6 space-y-4">
              <label className="block text-xs font-semibold uppercase tracking-widest text-muted-foreground">Mobile number</label>
              <div className="flex gap-2">
                <input
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-20 rounded-xl border border-border bg-background/60 px-3 py-3 text-center text-sm tabular-nums outline-none focus:border-ambient focus:ring-2 focus:ring-ring"
                  aria-label="Country code"
                />
                <div className="relative flex-1">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    inputMode="numeric"
                    placeholder="98765 43210"
                    className="w-full rounded-xl border border-border bg-background/60 py-3 pl-9 pr-3 text-sm tabular-nums outline-none focus:border-ambient focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>
              <button
                onClick={sendOtp}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-ambient px-4 py-3 text-sm font-semibold text-ambient-foreground shadow-glow transition hover:brightness-110"
              >
                Send OTP <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </button>
              <p className="text-center text-[0.7rem] text-muted-foreground">Demo OTP · real account is created in the backend.</p>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              <label className="block text-xs font-semibold uppercase tracking-widest text-muted-foreground">Verification code</label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  inputMode="numeric"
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
                onClick={() => setStage("phone")}
                className="block w-full text-center text-xs text-muted-foreground hover:text-foreground"
              >
                Change number
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
