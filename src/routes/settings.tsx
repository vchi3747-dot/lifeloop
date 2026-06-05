import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Coins, Palette, ShieldCheck, Fingerprint, Lock, LogOut, KeyRound, CheckCircle2, Heart, Copy, RefreshCw, UserPlus, LogOut as Leave, User, Save, Pencil } from "lucide-react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CURRENCIES, THEMES, biometricSupported, registerBiometric, useApp } from "@/lib/app-store";
import { getMe, createCouple, joinCouple, leaveCouple, upsertMyProfile } from "@/lib/couple.functions";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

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

        <ProfileSection />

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

function Section({ icon, title, subtitle, action, children }: { icon: React.ReactNode; title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-6 rounded-2xl border border-border bg-console/55 p-4 shadow-console backdrop-blur-xl">
      <div className="mb-3 flex items-center gap-2">
        <span className="rounded-full border border-ambient/40 bg-ambient-dim p-1.5 text-ambient">{icon}</span>
        <div className="flex-1">
          <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
          {subtitle && <p className="text-[0.7rem] text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function CoupleSection() {
  const qc = useQueryClient();
  const fetchMe = useServerFn(getMe);
  const createFn = useServerFn(createCouple);
  const joinFn = useServerFn(joinCouple);
  const leaveFn = useServerFn(leaveCouple);
  const { data, isLoading } = useQuery({ queryKey: ["me-couple"], queryFn: () => fetchMe() });
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = () => qc.invalidateQueries({ queryKey: ["me-couple"] });

  const onCreate = async () => {
    setBusy(true);
    try { await createFn(); toast.success("Invite code generated"); refresh(); }
    catch (e: any) { toast.error(e.message ?? "Failed"); }
    finally { setBusy(false); }
  };
  const onJoin = async () => {
    if (code.trim().length < 4) return toast.error("Enter the invite code");
    setBusy(true);
    try { await joinFn({ data: { code: code.trim() } }); toast.success("Joined couple!"); setCode(""); refresh(); }
    catch (e: any) { toast.error(e.message ?? "Failed"); }
    finally { setBusy(false); }
  };
  const onLeave = async () => {
    if (!confirm("Leave this couple? Your shared data will no longer be visible to you.")) return;
    setBusy(true);
    try { await leaveFn(); toast.success("Left couple"); refresh(); }
    catch (e: any) { toast.error(e.message ?? "Failed"); }
    finally { setBusy(false); }
  };
  const copy = (txt: string) => { navigator.clipboard.writeText(txt); toast.success("Copied"); };

  const couple = data?.couple as any;
  const partner = data?.partner as any;
  const isActive = couple && couple.status === "active" && partner;
  const isPending = couple && (!partner || couple.status !== "active");
  const hasNone = !couple;

  return (
    <Section icon={<Heart className="h-4 w-4" />} title="Couple" subtitle="Invite your partner or join with a code">
      {isLoading ? (
        <p className="text-xs text-muted-foreground">Loading…</p>
      ) : isActive ? (
        <div className="space-y-3">
          <div className="rounded-xl border border-border bg-background/40 p-3">
            <p className="text-[0.7rem] uppercase tracking-widest text-muted-foreground">Connected with</p>
            <p className="mt-1 text-sm font-semibold">{partner.name ?? "Partner"}</p>
          </div>
          <button onClick={onLeave} disabled={busy} className="inline-flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/20 disabled:opacity-40">
            <Leave className="h-3.5 w-3.5" /> Leave couple
          </button>
        </div>
      ) : isPending ? (
        <div className="space-y-3">
          <div className="rounded-xl border border-ambient/40 bg-ambient-dim p-3">
            <p className="text-[0.7rem] uppercase tracking-widest text-muted-foreground">Your invite code</p>
            <div className="mt-1 flex items-center gap-2">
              <code className="flex-1 select-all rounded-md bg-background/60 px-3 py-2 text-lg font-bold tracking-[0.3em] tabular-nums">{couple.invite_code}</code>
              <button onClick={() => copy(couple.invite_code)} className="rounded-md border border-border bg-background/60 p-2 hover:border-ambient/40"><Copy className="h-4 w-4" /></button>
            </div>
            <p className="mt-2 text-[0.7rem] text-muted-foreground">Share this with your partner so they can pair with you. Expires in 7 days.</p>
          </div>
          <div className="rounded-xl border border-border bg-background/40 p-3">
            <p className="text-sm font-semibold">Have your partner's code?</p>
            <p className="mt-1 text-[0.7rem] text-muted-foreground">Enter it below to pair instantly. Your pending code will be discarded.</p>
            <div className="mt-3 flex gap-2">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 12))}
                placeholder="Partner's code"
                className="flex-1 rounded-lg border border-border bg-background/60 px-3 py-2 text-sm tracking-[0.2em] tabular-nums outline-none focus:border-ambient focus:ring-2 focus:ring-ring"
              />
              <button onClick={onJoin} disabled={busy} className="rounded-lg bg-ambient px-3 py-1.5 text-xs font-semibold text-ambient-foreground shadow-glow disabled:opacity-40">
                Pair
              </button>
            </div>
          </div>
          <button onClick={onLeave} disabled={busy} className="inline-flex items-center gap-2 rounded-lg border border-border bg-background/60 px-3 py-1.5 text-xs text-muted-foreground hover:border-destructive/40 hover:text-destructive">
            <RefreshCw className="h-3.5 w-3.5" /> Discard my code
          </button>
        </div>
      ) : hasNone ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-background/40 p-3">
            <p className="text-sm font-semibold">Create a couple</p>
            <p className="mt-1 text-[0.7rem] text-muted-foreground">Generates an invite code to share with your partner.</p>
            <button onClick={onCreate} disabled={busy} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-ambient px-3 py-1.5 text-xs font-semibold text-ambient-foreground shadow-glow disabled:opacity-40">
              <UserPlus className="h-3.5 w-3.5" /> Generate invite code
            </button>
          </div>
          <div className="rounded-xl border border-border bg-background/40 p-3">
            <p className="text-sm font-semibold">Join with a code</p>
            <p className="mt-1 text-[0.7rem] text-muted-foreground">Already have an invite code from your partner?</p>
            <div className="mt-3 flex gap-2">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 12))}
                placeholder="ABCD23"
                className="flex-1 rounded-lg border border-border bg-background/60 px-3 py-2 text-sm tracking-[0.2em] tabular-nums outline-none focus:border-ambient focus:ring-2 focus:ring-ring"
              />
              <button onClick={onJoin} disabled={busy} className="rounded-lg bg-ambient px-3 py-1.5 text-xs font-semibold text-ambient-foreground shadow-glow disabled:opacity-40">
                Join
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </Section>
  );
}

const GENDER_LABELS: Record<string, string> = {
  male: "Male",
  female: "Female",
  other: "Other",
  prefer_not_to_say: "Prefer not to say",
};
const LABEL_LABELS: Record<string, string> = {
  spouse: "Spouse",
  girlfriend: "Girlfriend",
  boyfriend: "Boyfriend",
  partner: "Partner",
};

function ProfileSection() {
  const fetchMe = useServerFn(getMe);
  const { data, isLoading } = useQuery({ queryKey: ["me-couple"], queryFn: () => fetchMe() });
  const profile = data?.profile as any;
  const [open, setOpen] = useState(false);

  return (
    <Section
      icon={<User className="h-4 w-4" />}
      title="Profile"
      subtitle="Your name, birthday and partner details"
      action={
        <Button size="sm" variant="outline" onClick={() => setOpen(true)} disabled={isLoading || !profile} className="gap-1.5">
          <Pencil className="h-3.5 w-3.5" /> Edit profile
        </Button>
      }
    >
      {isLoading ? (
        <p className="text-xs text-muted-foreground">Loading…</p>
      ) : !profile ? (
        <p className="text-xs text-muted-foreground">No profile yet.</p>
      ) : (
        <dl className="grid gap-3 text-xs sm:grid-cols-2">
          <ProfileRow label="Your name" value={profile.name} />
          <ProfileRow label="Date of birth" value={profile.dob} />
          <ProfileRow label="Gender" value={GENDER_LABELS[profile.gender] ?? "—"} />
          <ProfileRow label="Relationship" value={profile.relationship_status === "married" ? "Married" : profile.relationship_status === "unmarried" ? "Unmarried" : "—"} />
          <ProfileRow label="Partner label" value={LABEL_LABELS[profile.partner_label] ?? "—"} />
          <ProfileRow label="Partner name" value={profile.partner_name} />
        </dl>
      )}
      <ProfileEditDialog open={open} onOpenChange={setOpen} profile={profile} />
    </Section>
  );
}

function ProfileRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="rounded-lg border border-border/60 bg-background/40 px-3 py-2">
      <dt className="text-[0.65rem] uppercase tracking-widest text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-foreground">{value || <span className="text-muted-foreground">—</span>}</dd>
    </div>
  );
}

function ProfileEditDialog({ open, onOpenChange, profile }: { open: boolean; onOpenChange: (v: boolean) => void; profile: any }) {
  const qc = useQueryClient();
  const saveFn = useServerFn(upsertMyProfile);
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState<"male" | "female" | "other" | "prefer_not_to_say">("prefer_not_to_say");
  const [relationship, setRelationship] = useState<"married" | "unmarried">("unmarried");
  const [partnerLabel, setPartnerLabel] = useState<"spouse" | "girlfriend" | "boyfriend" | "partner">("partner");
  const [partnerName, setPartnerName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !profile) return;
    setName(profile.name ?? "");
    setDob(profile.dob ?? "");
    setGender(profile.gender ?? "prefer_not_to_say");
    setRelationship(profile.relationship_status ?? "unmarried");
    setPartnerLabel(profile.partner_label ?? "partner");
    setPartnerName(profile.partner_name ?? "");
  }, [open, profile?.id]);

  const onSave = async () => {
    if (!name.trim()) return toast.error("Name is required");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return toast.error("Pick a valid date of birth");
    setBusy(true);
    try {
      await saveFn({ data: { name, dob, gender, relationship_status: relationship, partner_label: partnerLabel, partner_name: partnerName || "" } });
      toast.success("Profile updated");
      qc.invalidateQueries({ queryKey: ["me-couple"] });
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message ?? "Failed to save");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><User className="h-4 w-4" /> Edit profile</DialogTitle>
          <DialogDescription>Updates only your profile. Your partner's details are managed by them.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Your name">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
          </Field>
          <Field label="Date of birth">
            <Input type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
          </Field>
          <Field label="Gender">
            <Select value={gender} onValueChange={(v) => setGender(v as any)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="male">Male</SelectItem>
                <SelectItem value="female">Female</SelectItem>
                <SelectItem value="other">Other</SelectItem>
                <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Relationship">
            <Select value={relationship} onValueChange={(v) => setRelationship(v as any)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="unmarried">Unmarried</SelectItem>
                <SelectItem value="married">Married</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Partner label">
            <Select value={partnerLabel} onValueChange={(v) => setPartnerLabel(v as any)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="spouse">Spouse</SelectItem>
                <SelectItem value="girlfriend">Girlfriend</SelectItem>
                <SelectItem value="boyfriend">Boyfriend</SelectItem>
                <SelectItem value="partner">Partner</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Partner name">
            <Input value={partnerName} onChange={(e) => setPartnerName(e.target.value)} placeholder="Optional" />
          </Field>
        </div>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
          <Button onClick={onSave} disabled={busy} className="gap-2">
            <Save className="h-3.5 w-3.5" /> {busy ? "Updating…" : "Update profile"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="space-y-1">
      <span className="block text-[0.65rem] uppercase tracking-widest text-muted-foreground">{label}</span>
      {children}
    </label>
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
