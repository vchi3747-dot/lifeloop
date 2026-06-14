import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { ArrowLeft, Coins, Palette, ShieldCheck, Fingerprint, Lock, LogOut, KeyRound, CheckCircle2, Heart, Copy, RefreshCw, UserPlus, LogOut as Leave, User, Pencil, Loader2, Mail, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CURRENCIES, THEMES, biometricSupported, registerBiometric, useApp } from "@/lib/app-store";
import { getMe, createCouple, joinCouple, leaveCouple, regenerateInviteCode, deleteAccount, updateEmail, setChatStatus, updateCoupleRelationDate } from "@/lib/couple.functions";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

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
  const [openSection, setOpenSection] = useState<string | null>(null);

  const toggleSection = (id: string) => {
    setOpenSection((prev) => (prev === id ? null : id));
  };

  // Scroll to top on mount + auto-open section from URL hash
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    if (hash) {
      setOpenSection(hash);
      // Small delay for the collapsible animation before scrolling
      setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } else {
      scrollRef.current?.scrollTo(0, 0);
    }
  }, []);

  // Android hardware back button → go home
  const navigated = useRef(false);
  useEffect(() => {
    const onPop = () => {
      if (navigated.current) return;
      navigated.current = true;
      navigate({ to: "/" });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [navigate]);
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

      <main className="relative mx-auto flex h-screen max-w-2xl flex-col px-4 safe-top overflow-hidden">
        <div className="shrink-0">
          <div className="mt-2 flex items-center justify-between">
            <Link to="/" className="inline-flex items-center gap-1.5 rounded-full border border-border bg-console/60 px-3 py-1.5 text-xs text-muted-foreground backdrop-blur hover:text-foreground">
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </Link>
            <span className="text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">Settings</span>
          </div>

          <h1 className="mb-1 mt-5 text-2xl font-semibold tracking-tight">Preferences</h1>
          <p className="text-sm text-muted-foreground">Signed in as {app.auth.user?.email ?? app.auth.phone ?? "—"}</p>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto pb-28 space-y-0">

        {/* Currency */}
        <div id="currency">
        <CollapsibleSection icon={<Coins className="h-4 w-4" />} title="Currency" subtitle="Used across money manager" isOpen={openSection === "currency"} onToggle={() => toggleSection("currency")}>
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
        </CollapsibleSection>
        </div>

        {/* Theme */}
        <div id="theme">
        <CollapsibleSection icon={<Palette className="h-4 w-4" />} title="Theme" subtitle="Pick the mood of your console" isOpen={openSection === "theme"} onToggle={() => toggleSection("theme")}>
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
        </CollapsibleSection>
        </div>

        {/* Security */}
        <div id="security">
        <CollapsibleSection icon={<ShieldCheck className="h-4 w-4" />} title="App lock" subtitle="PIN, biometric & Face unlock" isOpen={openSection === "security"} onToggle={() => toggleSection("security")}>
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
        </CollapsibleSection>
        </div>

        <div id="profile">
        <ProfileSection isOpen={openSection === "profile"} onToggle={() => toggleSection("profile")} />

        </div>

        <div id="couple">
        <CoupleSection isOpen={openSection === "couple"} onToggle={() => toggleSection("couple")} />
        </div>

        <div id="account">
        <CollapsibleSection icon={<Lock className="h-4 w-4" />} title="Account" subtitle="Sign out, change email, or delete your account" isOpen={openSection === "account"} onToggle={() => toggleSection("account")}>
          <div className="space-y-4">
            <button
              onClick={logout}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-background/40 px-4 py-2 text-sm font-semibold text-foreground hover:border-ambient/40"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
            <UpdateEmailSection />
            <DeleteAccountSection />
            <div className="pt-2">
              <a
                href="/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-background/40 px-4 py-2 text-xs text-muted-foreground hover:text-ambient hover:border-ambient/40"
              >
                <Lock className="h-3.5 w-3.5" /> Privacy Policy
              </a>
            </div>
          </div>
        </CollapsibleSection>
        </div>
      </div>
      </main>
    </div>
  );
}

function CollapsibleSection({ icon, title, subtitle, action, children, isOpen, onToggle }: { icon: React.ReactNode; title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode; isOpen: boolean; onToggle: () => void }) {
  return (
    <Collapsible open={isOpen} onOpenChange={onToggle} className="mt-6 rounded-2xl border border-border bg-console/55 shadow-console backdrop-blur-xl">
      <CollapsibleTrigger className="flex w-full cursor-pointer items-center gap-2 px-4 pt-4 pb-2 text-left transition-opacity hover:opacity-80">
        <span className="rounded-full border border-ambient/40 bg-ambient-dim p-1.5 text-ambient shrink-0">{icon}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
          {subtitle && <p className="text-[0.7rem] text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
        <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
      </CollapsibleTrigger>
      <CollapsibleContent className="overflow-hidden px-4 pb-4 data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}

function CoupleSection({ isOpen, onToggle }: { isOpen: boolean; onToggle: () => void }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["me-couple"], queryFn: () => getMe() });
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = () => qc.invalidateQueries({ queryKey: ["me-couple"] });

  const onCreate = async () => {
    setBusy(true);
    try { await createCouple(); toast.success("Invite code generated"); refresh(); }
    catch (e: any) { toast.error(e.message ?? "Failed"); }
    finally { setBusy(false); }
  };
  const onJoin = async () => {
    if (code.trim().length < 4) return toast.error("Enter the invite code");
    setBusy(true);
    try { await joinCouple({ code: code.trim() }); toast.success("Joined couple!"); setCode(""); refresh(); }
    catch (e: any) { toast.error(e.message ?? "Failed"); }
    finally { setBusy(false); }
  };
  const onLeave = async () => {
    if (!confirm("Leave this couple? Your shared data will no longer be visible to you.")) return;
    setBusy(true);
    try { await leaveCouple(); toast.success("Left couple"); refresh(); }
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
    <CollapsibleSection icon={<Heart className="h-4 w-4" />} title="Couple" subtitle="Invite your partner or join with a code" isOpen={isOpen} onToggle={onToggle}>
      {isLoading ? (
        <p className="text-xs text-muted-foreground">Loading…</p>
      ) : isActive ? (
        <div className="space-y-3">
          <div className="rounded-xl border border-border bg-background/40 p-3">
            <p className="text-[0.7rem] uppercase tracking-widest text-muted-foreground">Connected with</p>
            <p className="mt-1 text-sm font-semibold">{partner.name ?? "Partner"}</p>
          </div>
          <RelationDateField couple={couple} onUpdated={refresh} />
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
            <button
              onClick={async () => {
                if (!confirm("Generate a new invite code? The old one will stop working.")) return;
                setBusy(true);
                try { await regenerateInviteCode(); toast.success("New code generated"); refresh(); }
                catch (e: any) { toast.error(e.message ?? "Failed"); }
                finally { setBusy(false); }
              }}
              disabled={busy}
              className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-border bg-background/60 px-2.5 py-1 text-[0.7rem] font-semibold text-muted-foreground hover:text-ambient disabled:opacity-40"
            >
              <RefreshCw className="h-3 w-3" /> Regenerate code
            </button>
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
    </CollapsibleSection>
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

function ProfileSection({ isOpen, onToggle }: { isOpen: boolean; onToggle: () => void }) {
  const app = useApp();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["me-couple"], queryFn: () => getMe() });
  const profile = data?.profile as any;
  const chatStatus = profile?.chat_status as string | null | undefined;

  const [editingStatus, setEditingStatus] = useState(false);
  const [statusDraft, setStatusDraft] = useState(chatStatus ?? "");
  useEffect(() => { setStatusDraft(chatStatus ?? ""); }, [chatStatus]);

  const saveStatus = async (value: string | null) => {
    try {
      await setChatStatus({ status: value });
      setEditingStatus(false);
      qc.invalidateQueries({ queryKey: ["me-couple"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update status");
    }
  };

  return (
    <CollapsibleSection
      icon={<User className="h-4 w-4" />}
      title="Profile"
      subtitle="Your name, birthday and partner details"
      isOpen={isOpen}
      onToggle={onToggle}
      action={
        <Link to="/settings/profile/edit">
          <Button size="sm" variant="outline" disabled={isLoading || !profile} className="gap-1.5">
            <Pencil className="h-3.5 w-3.5" /> Edit profile
          </Button>
        </Link>
      }
    >
      {isLoading ? (
        <p className="text-xs text-muted-foreground">Loading…</p>
      ) : !profile ? (
        <p className="text-xs text-muted-foreground">No profile yet.</p>
      ) : (
        <>
          {/* Status editing */}
          <div className="mb-4 rounded-xl border border-border bg-background/40 p-3 backdrop-blur">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[0.65rem] uppercase tracking-widest text-muted-foreground">Status</span>
                {editingStatus ? (
                  <>
                    <input
                      autoFocus
                      value={statusDraft}
                      maxLength={60}
                      onChange={(e) => setStatusDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") { e.preventDefault(); saveStatus(statusDraft.trim() || null); }
                        if (e.key === "Escape") { setEditingStatus(false); setStatusDraft(chatStatus ?? ""); }
                      }}
                      placeholder="e.g. In a meeting…"
                      className="w-36 rounded-md border border-border bg-background/60 px-2 py-1 text-xs outline-none focus:border-ambient"
                    />
                    <button
                      type="button"
                      onClick={() => saveStatus(statusDraft.trim() || null)}
                      className="rounded-md border border-border px-2 py-1 text-[0.65rem] font-semibold hover:bg-panel-hover"
                    >
                      Save
                    </button>
                  </>
                ) : (
                  <>
                    <span className="italic text-foreground/80">{chatStatus || "No status"}</span>
                    <button
                      type="button"
                      onClick={() => setEditingStatus(true)}
                      aria-label="Edit status"
                      className="rounded-md border border-border p-1 hover:bg-panel-hover"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <dl className="grid gap-3 text-xs sm:grid-cols-2">
            <ProfileRow label="Your name" value={profile.name} />
            <ProfileRow label="Date of birth" value={profile.dob} />
            <ProfileRow label="Gender" value={GENDER_LABELS[profile.gender] ?? "—"} />
            <ProfileRow label="Relationship" value={profile.relationship_status === "married" ? "Married" : profile.relationship_status === "unmarried" ? "Unmarried" : "—"} />
            <ProfileRow label="Partner label" value={LABEL_LABELS[profile.partner_label] ?? "—"} />
            <ProfileRow label="Partner name" value={profile.partner_name} />
            <ProfileRow label="Email" value={app.auth.user?.email ? <span className="flex items-center gap-1.5">{app.auth.user.email} <span className="inline-flex items-center rounded-full bg-emerald-400/15 px-1.5 py-0.5 text-[0.55rem] font-semibold uppercase tracking-widest text-emerald-400 border border-emerald-400/30">✓ Verified</span></span> : null} />
          </dl>
        </>
      )}
    </CollapsibleSection>
  );
}

function ProfileRow({ label, value }: { label: string; value?: string | React.ReactNode | null }) {
  return (
    <div className="rounded-lg border border-border/60 bg-background/40 px-3 py-2">
      <dt className="text-[0.65rem] uppercase tracking-widest text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-foreground">{value || <span className="text-muted-foreground">—</span>}</dd>
    </div>
  );
}



function DeleteAccountSection() {
  const navigate = useNavigate();
  const [stage, setStage] = useState<"idle" | "confirm" | "otp">("idle");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const app = useApp();
  const email = app.auth.user?.email ?? "";

  const sendOtp = async () => {
    if (!email) return toast.error("No email associated with this account");
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false },
      });
      if (error) throw error;
      setStage("otp");
      toast.success("Code sent", { description: `Check ${email} for a 6-digit code.` });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not send code");
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (otp.length !== 6) return toast.error("Enter the 6-digit code");
    setBusy(true);
    try {
      await deleteAccount(otp);
      toast.success("Account deleted");
      navigate({ to: "/login" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete account");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-destructive">Delete account</p>
          <p className="text-[0.7rem] text-muted-foreground">Permanently remove your account and all shared data</p>
        </div>
        <button
          onClick={() => setStage("confirm")}
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/20"
        >
          Delete
        </button>
      </div>

      <Dialog open={stage === "confirm"} onOpenChange={(v) => { if (!v) { setStage("idle"); setOtp(""); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive">Are you sure?</DialogTitle>
            <DialogDescription>
              This will permanently delete your account and cannot be undone. Your partner will be unpaired and all shared data (tasks, messages, expenses, etc.) will be wiped.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-muted-foreground">
            <p>• Your profile and account will be deleted</p>
            <p>• You will be unpaired from your partner</p>
            <p>• All shared data will be permanently removed</p>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setStage("idle")} disabled={busy}>Cancel</Button>
            <Button variant="destructive" onClick={sendOtp} disabled={busy} className="gap-2">
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Send verification code
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={stage === "otp"} onOpenChange={(v) => { if (!v) { setStage("idle"); setOtp(""); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive">Enter verification code</DialogTitle>
            <DialogDescription>
              Enter the 6-digit code sent to {email} to confirm account deletion.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            placeholder="123456"
            className="text-center text-lg tracking-[0.5em] tabular-nums"
          />
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => { setStage("idle"); setOtp(""); }} disabled={busy}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={busy || otp.length !== 6} className="gap-2">
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Delete my account forever
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function UpdateEmailSection() {
  const qc = useQueryClient();
  const app = useApp();
  const currentEmail = app.auth.user?.email ?? "";
  const [stage, setStage] = useState<"hidden" | "idle" | "otp">("hidden");
  const [newEmail, setNewEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);

  const sendOtp = async () => {
    if (!newEmail.trim()) return toast.error("Enter a new email address");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) return toast.error("Enter a valid email address");
    if (newEmail === currentEmail) return toast.error("New email is the same as current email");
    setBusy(true);
    try {
      await updateEmail(newEmail);
      setStage("otp");
      toast.success("Code sent", { description: `Check ${newEmail} for a 6-digit code.` });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not send code");
    } finally {
      setBusy(false);
    }
  };

  const confirmUpdate = async () => {
    if (otp.length !== 6) return toast.error("Enter the 6-digit code");
    setBusy(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: newEmail,
        token: otp,
        type: "email",
      });
      if (error) throw error;
      toast.success("Email updated!", { description: "Your email has been changed to " + newEmail });
      setStage("hidden");
      setNewEmail("");
      setOtp("");
      // Refresh user data to reflect the new email
      await supabase.auth.getUser();
      qc.invalidateQueries({ queryKey: ["me"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Invalid or expired code");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-border bg-background/40 p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[0.7rem] uppercase tracking-widest text-muted-foreground">Current email</p>
            <p className="mt-1 text-sm font-medium">{currentEmail || "—"}</p>
          </div>
          {currentEmail && (
            <span className="inline-flex items-center rounded-full bg-emerald-400/15 px-2 py-0.5 text-[0.55rem] font-semibold uppercase tracking-widest text-emerald-400 border border-emerald-400/30">
              ✓ Verified
            </span>
          )}
        </div>
      </div>

      <button
        onClick={() => setStage("idle")}
        className="inline-flex items-center gap-2 rounded-lg border border-border bg-background/60 px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
      >
        <Mail className="h-3.5 w-3.5" /> Change email
      </button>

      <Dialog open={stage === "idle"} onOpenChange={(v) => { if (!v) { setNewEmail(""); setOtp(""); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Mail className="h-4 w-4" /> Change email</DialogTitle>
            <DialogDescription>
              Enter your new email address. We'll send a verification code to confirm the change.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <p className="mb-1.5 text-[0.65rem] uppercase tracking-widest text-muted-foreground">New email</p>
              <Input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="new@example.com"
                className="text-sm"
              />
            </div>
            <div className="rounded-lg border border-ambient/30 bg-ambient/5 p-2.5 text-[0.7rem] text-muted-foreground">
              <p>A verification code will be sent to the new email address.</p>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => { setNewEmail(""); setOtp(""); }} disabled={busy}>Cancel</Button>
            <Button onClick={sendOtp} disabled={busy || !newEmail.trim()} className="gap-2">
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Send verification code
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={stage === "otp"} onOpenChange={(v) => { if (!v) { setStage("idle"); setOtp(""); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Mail className="h-4 w-4" /> Verify new email</DialogTitle>
            <DialogDescription>
              Enter the 6-digit code sent to {newEmail} to confirm the email change.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            placeholder="123456"
            className="text-center text-lg tracking-[0.5em] tabular-nums"
          />
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => { setStage("idle"); setOtp(""); }} disabled={busy}>Cancel</Button>
            <Button onClick={confirmUpdate} disabled={busy || otp.length !== 6} className="gap-2">
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Verify & update email
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RelationDateField({ couple, onUpdated }: { couple: any; onUpdated: () => void }) {
  const [date, setDate] = useState(couple?.relation_started_on ?? "");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await updateCoupleRelationDate({ relationStartedOn: date || null });
      toast.success("Date saved");
      onUpdated();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    } finally { setBusy(false); }
  };

  return (
    <div className="rounded-xl border border-border bg-background/40 p-3">
      <p className="mb-1.5 text-[0.7rem] uppercase tracking-widest text-muted-foreground">When did your relationship start?</p>
      <div className="flex items-center gap-2">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="flex-1 rounded-lg border border-border bg-background/60 px-3 py-2 text-sm outline-none focus:border-ambient focus:ring-2 focus:ring-ring [color-scheme:dark]"
        />
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="rounded-lg bg-ambient px-3 py-2 text-xs font-semibold text-ambient-foreground shadow-glow disabled:opacity-40"
        >
          {busy ? "..." : "Save"}
        </button>
        {couple?.relation_started_on && (
          <button
            type="button"
            onClick={async () => {
              setDate("");
              setBusy(true);
              try {
                await updateCoupleRelationDate({ relationStartedOn: null });
                toast.success("Date cleared");
                onUpdated();
              } catch (e) {
                toast.error(e instanceof Error ? e.message : "Failed");
              } finally { setBusy(false); }
            }}
            className="rounded-lg border border-border bg-background/60 px-3 py-2 text-xs text-muted-foreground hover:text-destructive"
          >
            Clear
          </button>
        )}
      </div>
    </div>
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
