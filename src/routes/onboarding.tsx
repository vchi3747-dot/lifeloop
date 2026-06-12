import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowRight, Copy, Loader2, UserPlus, Sparkles, Share2, LogOut, RefreshCw } from "lucide-react";
import { useApp } from "@/lib/app-store";
import { createCouple, getMe, joinCouple, upsertMyProfile, regenerateInviteCode, updateCoupleRelationDate } from "@/lib/couple.functions";

export const Route = createFileRoute("/onboarding")({
  head: () => ({ meta: [{ title: "Set up · Couple Copilot" }] }),
  component: OnboardingPage,
});

type Step = "profile" | "couple" | "lock" | "done";

function OnboardingPage() {
  const { auth, isReady, lock, setPin, signOut } = useApp();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [editProfile, setEditProfile] = useState(false);
  const [skipCouple, setSkipCouple] = useState(false);
  const [viewCouple, setViewCouple] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["me"],
    queryFn: () => getMe(),
    enabled: isReady && !!auth.user,
  });

  useEffect(() => {
    if (isReady && !auth.user) navigate({ to: "/login" });
  }, [isReady, auth.user, navigate]);

  const step: Step = useMemo(() => {
    if (editProfile) return "profile";
    if (!data) return "profile";
    if (!data.profile?.onboarded_at) return "profile";
    if (viewCouple) return "couple";
    if (!data.couple && !skipCouple) return "couple";
    if (!lock.pin) return "lock";
    return "done";
  }, [data, lock.pin, editProfile, skipCouple, viewCouple]);

  useEffect(() => {
    if (step === "done") navigate({ to: "/" });
  }, [step, navigate]);

  if (!isReady || isLoading) {
    return <Center><Loader2 className="h-6 w-6 animate-spin text-ambient" /></Center>;
  }

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 console-grid opacity-30" />
      <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-ambient/25 blur-3xl" />
      <main className="relative mx-auto max-w-xl px-4 py-10">
        <div className="mb-4 flex items-center justify-between text-xs text-muted-foreground">
          <span className="truncate">{auth.user?.email}</span>
          <button
            onClick={async () => {
              await signOut();
              navigate({ to: "/login" });
            }}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-background/40 px-3 py-1.5 hover:border-ambient/40 hover:text-foreground"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
        <Stepper step={step} />
        <div className="mt-6 rounded-3xl border border-border bg-console/55 p-6 shadow-console backdrop-blur-2xl">
          {step === "profile" && (
            <ProfileStep
              initial={data?.profile ?? null}
              onDone={() => {
                setEditProfile(false);
                qc.invalidateQueries({ queryKey: ["me"] });
              }}
            />
          )}
          {step === "couple" && (
            <CoupleStep
              me={data!}
              onDone={() => { setViewCouple(false); setSkipCouple(false); refetch(); }}
              onBack={() => { setViewCouple(false); setSkipCouple(false); setEditProfile(true); }}
              onSkip={() => { setViewCouple(false); setSkipCouple(true); }}
            />
          )}
          {step === "lock" && <LockStep onDone={(p) => { setPin(p); navigate({ to: "/" }); }} onBack={() => setViewCouple(true)} />}
        </div>
      </main>
    </div>
  );
}

function Stepper({ step }: { step: Step }) {
  const steps: { id: Step; label: string }[] = [
    { id: "profile", label: "Profile" },
    { id: "couple", label: "Couple" },
    { id: "lock", label: "Lock" },
  ];
  const idx = steps.findIndex((s) => s.id === step);
  return (
    <div className="flex items-center justify-center gap-2 text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">
      {steps.map((s, i) => (
        <div key={s.id} className="flex items-center gap-2">
          <span className={`flex h-6 w-6 items-center justify-center rounded-full border ${i <= idx ? "border-ambient bg-ambient text-ambient-foreground shadow-glow" : "border-border"}`}>
            {i + 1}
          </span>
          <span className={i === idx ? "text-foreground" : ""}>{s.label}</span>
          {i < steps.length - 1 && <span className="h-px w-6 bg-border" />}
        </div>
      ))}
    </div>
  );
}

function ProfileStep({ initial, onDone }: { initial: { name: string | null; dob: string | null; gender: "male" | "female" | "other" | "prefer_not_to_say" | null; relationship_status: "married" | "unmarried" | null; partner_name: string | null } | null; onDone: () => void }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [dob, setDob] = useState(initial?.dob ?? "");
  const [gender, setGender] = useState<"male" | "female" | "other" | "prefer_not_to_say">(initial?.gender ?? "male");
  const [status, setStatus] = useState<"married" | "unmarried">(initial?.relationship_status ?? "unmarried");
  const [partnerName, setPartnerName] = useState(initial?.partner_name ?? "");
  const [busy, setBusy] = useState(false);

  const partnerLabel = useMemo<"spouse" | "girlfriend" | "boyfriend" | "partner">(() => {
    if (status === "married") return "spouse";
    if (gender === "female") return "boyfriend";
    if (gender === "male") return "girlfriend";
    return "partner";
  }, [status, gender]);

  const save = async () => {
    if (!name.trim()) return toast.error("Enter your name");
    if (!dob) return toast.error("Enter your date of birth");
    setBusy(true);
    try {
      await upsertMyProfile({
        name: name.trim(), dob, gender,
        relationship_status: status,
        partner_label: partnerLabel,
        partner_name: partnerName.trim(),
      });
      toast.success("Profile saved");
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-xl font-semibold">Tell us about you</h2>
        <p className="mt-1 text-sm text-muted-foreground">We use this to personalise the dashboard for both of you.</p>
      </header>
      <Field label="Your name">
        <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="Nicknames would be cute." />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date of birth">
          <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className={`${inputCls} [color-scheme:dark]`} />
        </Field>
        <Field label="Gender">
          <select value={gender} onChange={(e) => setGender(e.target.value as typeof gender)} className={inputCls}>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
            <option value="prefer_not_to_say">Prefer not to say</option>
          </select>
        </Field>
      </div>
      <Field label="Relationship status">
        <div className="grid grid-cols-2 gap-2">
          {(["unmarried", "married"] as const).map((s) => (
            <button key={s} onClick={() => setStatus(s)}
              className={`rounded-xl border px-3 py-2.5 text-sm capitalize transition ${status === s ? "border-ambient bg-ambient-dim shadow-glow" : "border-border bg-background/40 hover:border-ambient/40"}`}>
              {s}
            </button>
          ))}
        </div>
      </Field>
      <Field label={`Your ${partnerLabel}'s name (optional)`}>
        <input value={partnerName} onChange={(e) => setPartnerName(e.target.value)} className={inputCls} placeholder="Adam" />
      </Field>
      <button onClick={save} disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-ambient px-4 py-3 text-sm font-semibold text-ambient-foreground shadow-glow transition hover:brightness-110 disabled:opacity-60">
        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
        Continue <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}

function CoupleStep({ me, onDone, onBack, onSkip }: { me: Awaited<ReturnType<typeof getMe>>; onDone: () => void; onBack: () => void; onSkip: () => void }) {
  const [mode, setMode] = useState<"choose" | "create" | "join">(me.couple ? "create" : "choose");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [invite, setInvite] = useState<string | null>(me.couple?.invite_code ?? null);
  const [relationDate, setRelationDate] = useState(me.couple?.relation_started_on ?? "");

  const handleCreate = async () => {
    setBusy(true);
    try {
      const res = await createCouple();
      setInvite(res.couple?.invite_code ?? null);
      setMode("create");
      toast.success("Couple created");
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally { setBusy(false); }
  };

  const handleJoin = async () => {
    if (code.trim().length < 4) return toast.error("Enter the invite code");
    setBusy(true);
    try {
      await joinCouple({ code: code.trim() });
      toast.success("Joined!");
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to join");
    } finally { setBusy(false); }
  };

  const copy = async () => {
    if (!invite) return;
    await navigator.clipboard.writeText(invite);
    toast.success("Code copied");
  };

  const share = async () => {
    if (!invite) return;
    const text = `Join me on Couple Copilot. My invite code is ${invite}`;
    if (navigator.share) {
      try { await navigator.share({ title: "Couple Copilot", text }); } catch { /* */ }
    } else {
      await navigator.clipboard.writeText(text);
      toast.success("Invite message copied");
    }
  };

  if (mode === "choose") {
    return (
      <div className="space-y-4">
        <header>
          <h2 className="text-xl font-semibold">Connect with your partner</h2>
          <p className="mt-1 text-sm text-muted-foreground">Either of you can start — the other joins with the code.</p>
        </header>
        <button onClick={onBack} className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4">
          ← Back to profile
        </button>
        <button onClick={() => setMode("create")}
          className="flex w-full items-center justify-between rounded-2xl border border-border bg-background/40 p-4 text-left backdrop-blur hover:border-ambient/50">
          <span className="flex items-center gap-3">
            <Sparkles className="h-5 w-5 text-ambient" />
            <span>
              <span className="block text-sm font-semibold">Create a couple</span>
              <span className="text-xs text-muted-foreground">Get an invite code to share</span>
            </span>
          </span>
          <ArrowRight className="h-4 w-4" />
        </button>
        <button onClick={() => setMode("join")}
          className="flex w-full items-center justify-between rounded-2xl border border-border bg-background/40 p-4 text-left backdrop-blur hover:border-ambient/50">
          <span className="flex items-center gap-3">
            <UserPlus className="h-5 w-5 text-ambient" />
            <span>
              <span className="block text-sm font-semibold">Join a couple</span>
              <span className="text-xs text-muted-foreground">Enter your partner's invite code</span>
            </span>
          </span>
          <ArrowRight className="h-4 w-4" />
        </button>
        <button onClick={onSkip} className="block w-full text-center text-xs text-muted-foreground hover:text-foreground">
          Skip for now — you can pair later from Settings
        </button>
      </div>
    );
  }

  if (mode === "create") {
    return (
      <div className="space-y-5">
        <header>
          <h2 className="text-xl font-semibold">Share with your partner</h2>
          <p className="mt-1 text-sm text-muted-foreground">They install Couple Copilot, sign in with their own number, and enter this code.</p>
        </header>
        {!invite ? (            <button onClick={handleCreate} disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-ambient px-4 py-3 text-sm font-semibold text-ambient-foreground shadow-glow transition hover:brightness-110 disabled:opacity-60">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Generate invite code
            </button>
          ) : (
            <>
              <div className="space-y-3 mb-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">When did your relationship start? (optional)</p>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={relationDate}
                    onChange={(e) => setRelationDate(e.target.value)}
                    className="flex-1 rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm outline-none focus:border-ambient focus:ring-2 focus:ring-ring [color-scheme:dark]"
                  />
                  {relationDate && (
                    <button
                      type="button"
                      onClick={() => setRelationDate("")}
                      className="rounded-lg border border-border bg-background/60 px-2.5 py-2 text-xs text-muted-foreground hover:text-destructive"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await updateCoupleRelationDate({ relationStartedOn: relationDate || null });
                      toast.success("Date saved");
                    } catch (e) {
                      toast.error(e instanceof Error ? e.message : "Failed to save");
                    } finally { setBusy(false); }
                  }}
                  disabled={busy}
                  className="rounded-lg bg-ambient px-3 py-1.5 text-xs font-semibold text-ambient-foreground shadow-glow disabled:opacity-40"
                >
                  Save date
                </button>
              </div>
              <div className="rounded-2xl border border-ambient/40 bg-ambient-dim p-6 text-center shadow-glow">
              <p className="text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">Invite code</p>
              <p className="mt-2 text-4xl font-bold tracking-[0.4em] tabular-nums">{invite}</p>
              <p className="mt-2 text-xs text-muted-foreground">Expires in 7 days</p>
            </div>
            <button
              onClick={async () => {
                if (!confirm("Generate a new invite code? The old one will stop working.")) return;
                setBusy(true);
                try {
                  const res = await regenerateInviteCode();
                  setInvite(res.invite_code);
                  toast.success("New code generated");
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Failed");
                } finally { setBusy(false); }
              }}
              disabled={busy}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-background/40 py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground disabled:opacity-60"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Regenerate code
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={copy} className="flex items-center justify-center gap-2 rounded-xl border border-border bg-background/40 py-3 text-sm hover:border-ambient/40">
                <Copy className="h-4 w-4" /> Copy
              </button>
              <button onClick={share} className="flex items-center justify-center gap-2 rounded-xl border border-border bg-background/40 py-3 text-sm hover:border-ambient/40">
                <Share2 className="h-4 w-4" /> Share
              </button>
            </div>
            <p className="text-center text-xs text-muted-foreground">Waiting for your partner to join…</p>
            <button onClick={onDone}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-ambient px-4 py-3 text-sm font-semibold text-ambient-foreground shadow-glow transition hover:brightness-110">
              Continue without partner for now <ArrowRight className="h-4 w-4" />
            </button>
            <button onClick={() => onDone()} className="block w-full text-center text-xs text-muted-foreground hover:text-foreground">
              Refresh status
            </button>
          </>
        )}
        <button onClick={() => setMode("choose")} className="block w-full text-center text-xs text-muted-foreground hover:text-foreground">
          Back
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-xl font-semibold">Enter invite code</h2>
        <p className="mt-1 text-sm text-muted-foreground">Get the 6-character code from your partner.</p>
      </header>
      <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
        className={`${inputCls} text-center text-2xl tracking-[0.4em] tabular-nums uppercase`}
        placeholder="ABC123" maxLength={8} />
      <button onClick={handleJoin} disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-ambient px-4 py-3 text-sm font-semibold text-ambient-foreground shadow-glow transition hover:brightness-110 disabled:opacity-60">
        {busy && <Loader2 className="h-4 w-4 animate-spin" />} Join couple
      </button>
      <button onClick={() => setMode("choose")} className="block w-full text-center text-xs text-muted-foreground hover:text-foreground">
        Back
      </button>
    </div>
  );
}

function LockStep({ onDone, onBack }: { onDone: (pin: string) => void; onBack: () => void }) {
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const save = () => {
    if (pin.length < 4) return toast.error("PIN must be at least 4 digits");
    if (pin !== pin2) return toast.error("PINs don't match");
    onDone(pin);
  };
  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-xl font-semibold">Set an app lock</h2>
        <p className="mt-1 text-sm text-muted-foreground">A short PIN keeps the dashboard private on this device. You can add biometric later in Settings.</p>
      </header>
      <button onClick={onBack} className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4">
        ← Back to couple
      </button>
      <Field label="PIN (4-6 digits)">
        <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
          inputMode="numeric" type="password" className={`${inputCls} text-center tracking-[0.5em] tabular-nums`} />
      </Field>
      <Field label="Confirm PIN">
        <input value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, "").slice(0, 6))}
          inputMode="numeric" type="password" className={`${inputCls} text-center tracking-[0.5em] tabular-nums`} />
      </Field>
      <button onClick={save}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-ambient px-4 py-3 text-sm font-semibold text-ambient-foreground shadow-glow transition hover:brightness-110">
        Finish setup <ArrowRight className="h-4 w-4" />
      </button>
      <Link to="/" className="block w-full text-center text-xs text-muted-foreground hover:text-foreground">
        Skip for now
      </Link>
    </div>
  );
}

const inputCls = "w-full rounded-xl border border-border bg-background/60 px-3 py-3 text-sm outline-none focus:border-ambient focus:ring-2 focus:ring-ring";
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
function Center({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-screen items-center justify-center bg-background">{children}</div>;
}
