import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Coins, Palette, ShieldCheck, Fingerprint, Lock, LogOut, KeyRound, CheckCircle2, Heart, Copy, RefreshCw, UserPlus, LogOut as Leave } from "lucide-react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CURRENCIES, THEMES, biometricSupported, registerBiometric, useApp } from "@/lib/app-store";
import { getMe, createCouple, joinCouple, leaveCouple } from "@/lib/couple.functions";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings · Couple Copilot" },
      { name: "description", content: "Choose currency, theme, and security settings." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const app = useApp();
  const navigate = useNavigate();
  const [pin, setPinDraft] = useState("");
  const [pin2, setPin2] = useState("");

  const savePin = () => {
    if (pin.length < 4) return toast.error("PIN must be at least 4 digits");
    if (pin !== pin2) return toast.error("PINs don't match");
    app.setPin(pin);
    setPinDraft("");
    setPin2("");
    toast.success("PIN saved");
  };

  const enableBio = async () => {
    if (!app.lock.pin) return toast.error("Set a PIN first");
    const ok = await registerBiometric(app.auth.phone ?? "user");
    if (ok) {
      app.setBiometricEnabled(true);
      toast.success("Biometric enabled");
    } else {
      toast.error("Biometric not available");
    }
  };

  const logout = async () => {
    await app.signOut();
    navigate({ to: "/login" });
  };

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 console-grid opacity-30" />
      <div className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-ambient/20 blur-3xl" />

      <main className="relative mx-auto max-w-2xl px-4 pb-28 pt-6">
        <div className="mb-5 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 rounded-full border border-border bg-console/60 px-3 py-1.5 text-xs text-muted-foreground backdrop-blur hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </Link>
          <span className="text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">Settings</span>
        </div>

        <h1 className="text-2xl font-semibold tracking-tight">Preferences</h1>
        <p className="mt-1 text-sm text-muted-foreground">Signed in as {app.auth.phone ?? "—"}</p>

        {/* Currency */}
        <Section icon={<Coins className="h-4 w-4" />} title="Currency" subtitle="Used across money manager">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {CURRENCIES.map((c) => {
              const active = app.currency === c.code;
              return (
                <button
                  key={c.code}
                  onClick={() => app.setCurrency(c.code)}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm backdrop-blur transition ${
                    active ? "border-ambient bg-ambient-dim shadow-glow" : "border-border bg-background/40 hover:border-ambient/40"
                  }`}
                >
                  <span>
                    <span className="text-base font-semibold tabular-nums">{c.symbol}</span>
                    <span className="ml-2 text-xs text-muted-foreground">{c.code}</span>
                  </span>
                  {active && <CheckCircle2 className="h-4 w-4 text-ambient" />}
                </button>
              );
            })}
          </div>
        </Section>

        {/* Theme */}
        <Section icon={<Palette className="h-4 w-4" />} title="Theme" subtitle="Pick the mood of your console">
          <div className="grid gap-2 sm:grid-cols-2">
            {THEMES.map((t) => {
              const active = app.theme === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => app.setTheme(t.id)}
                  className={`group relative overflow-hidden rounded-xl border p-3 text-left transition ${
                    active ? "border-ambient shadow-glow" : "border-border hover:border-ambient/40"
                  }`}
                >
                  <ThemeSwatch id={t.id} />
                  <div className="relative">
                    <p className="text-sm font-semibold">{t.label}</p>
                    <p className="mt-0.5 text-[0.7rem] text-muted-foreground">{t.tagline}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </Section>

        {/* Security */}
        <Section icon={<ShieldCheck className="h-4 w-4" />} title="App lock" subtitle="PIN, biometric & Face unlock">
          <div className="space-y-3">
            <div className="rounded-xl border border-border bg-background/40 p-3 backdrop-blur">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                <KeyRound className="h-3.5 w-3.5" /> {app.lock.pin ? "Change PIN" : "Set PIN"}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="password"
                  inputMode="numeric"
                  value={pin}
                  onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="New PIN (4–6 digits)"
                  className="rounded-lg border border-border bg-background/60 px-3 py-2 text-sm tabular-nums outline-none focus:border-ambient focus:ring-2 focus:ring-ring"
                />
                <input
                  type="password"
                  inputMode="numeric"
                  value={pin2}
                  onChange={(e) => setPin2(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="Confirm PIN"
                  className="rounded-lg border border-border bg-background/60 px-3 py-2 text-sm tabular-nums outline-none focus:border-ambient focus:ring-2 focus:ring-ring"
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button onClick={savePin} className="rounded-lg bg-ambient px-3 py-1.5 text-xs font-semibold text-ambient-foreground shadow-glow hover:brightness-110">
                  Save PIN
                </button>
                {app.lock.pin && (
                  <>
                    <button onClick={app.lockApp} className="rounded-lg border border-border bg-background/60 px-3 py-1.5 text-xs text-foreground hover:border-ambient/40">
                      Lock now
                    </button>
                    <button
                      onClick={() => {
                        app.clearPin();
                        toast.success("PIN removed");
                      }}
                      className="rounded-lg border border-border bg-background/60 px-3 py-1.5 text-xs text-muted-foreground hover:text-destructive"
                    >
                      Remove PIN
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border bg-background/40 p-3 backdrop-blur">
              <div className="flex items-center gap-3">
                <div className="rounded-full border border-ambient/40 bg-ambient-dim p-2"><Fingerprint className="h-4 w-4 text-ambient" /></div>
                <div>
                  <p className="text-sm font-semibold">Biometric / Face unlock</p>
                  <p className="text-[0.7rem] text-muted-foreground">
                    {biometricSupported() ? "Uses your device fingerprint or Face ID" : "Not supported on this device"}
                  </p>
                </div>
              </div>
              {app.lock.biometricEnabled ? (
                <button
                  onClick={() => {
                    app.setBiometricEnabled(false);
                    toast.success("Biometric disabled");
                  }}
                  className="rounded-lg border border-border bg-background/60 px-3 py-1.5 text-xs"
                >
                  Disable
                </button>
              ) : (
                <button
                  onClick={enableBio}
                  disabled={!biometricSupported()}
                  className="rounded-lg bg-ambient px-3 py-1.5 text-xs font-semibold text-ambient-foreground shadow-glow disabled:opacity-40"
                >
                  Enable
                </button>
              )}
            </div>
          </div>
        </Section>

        <CoupleSection />

        <Section icon={<Lock className="h-4 w-4" />} title="Account" subtitle="">
          <button
            onClick={logout}
            className="inline-flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-2 text-sm font-semibold text-destructive hover:bg-destructive/20"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </Section>
      </main>
    </div>
  );
}

function Section({ icon, title, subtitle, children }: { icon: React.ReactNode; title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="mt-6 rounded-2xl border border-border bg-console/55 p-4 shadow-console backdrop-blur-xl">
      <div className="mb-3 flex items-center gap-2">
        <span className="rounded-full border border-ambient/40 bg-ambient-dim p-1.5 text-ambient">{icon}</span>
        <div>
          <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
          {subtitle && <p className="text-[0.7rem] text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function ThemeSwatch({ id }: { id: string }) {
  const gradients: Record<string, string> = {
    "glass-dark": "from-[#0a1024] via-[#1a2660] to-[#3aa9ff]",
    "glass-light": "from-[#eef3ff] via-[#cfe0ff] to-[#7aa6ff]",
    "neon-arcade": "from-[#0c0820] via-[#5b00b3] to-[#ff2bd6]",
    "console-amber": "from-[#0a0703] via-[#3a1f00] to-[#ffb547]",
  };
  return (
    <div className={`mb-2 h-10 w-full rounded-lg bg-gradient-to-r ${gradients[id] ?? gradients["glass-dark"]} opacity-80`} />
  );
}
