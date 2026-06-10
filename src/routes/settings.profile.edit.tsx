import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { ArrowLeft, Save, Loader2, User } from "lucide-react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useApp } from "@/lib/app-store";
import { getMe, upsertMyProfile } from "@/lib/couple.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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

export const Route = createFileRoute("/settings/profile/edit")({
  head: () => ({
    meta: [
      { title: "Edit Profile · Settings · Couple Copilot" },
      { name: "description", content: "Edit your profile information." },
    ],
  }),
  component: ProfileEditPage,
});

function ProfileEditPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const app = useApp();
  const { data, isLoading } = useQuery({ queryKey: ["me-couple"], queryFn: () => getMe() });
  const profile = data?.profile as any;

  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState<"male" | "female" | "other" | "prefer_not_to_say">("prefer_not_to_say");
  const [relationship, setRelationship] = useState<"married" | "unmarried">("unmarried");
  const [partnerLabel, setPartnerLabel] = useState<"spouse" | "girlfriend" | "boyfriend" | "partner">("partner");
  const [partnerName, setPartnerName] = useState("");
  const [busy, setBusy] = useState(false);

  // Pre-fill form when profile loads
  useEffect(() => {
    if (!profile) return;
    setName(profile.name ?? "");
    setDob(profile.dob ?? "");
    setGender(profile.gender ?? "prefer_not_to_say");
    setRelationship(profile.relationship_status ?? "unmarried");
    setPartnerLabel(profile.partner_label ?? "partner");
    setPartnerName(profile.partner_name ?? "");
  }, [profile]);

  // Android back button → go back to settings
  const navigated = useRef(false);
  useEffect(() => {
    const onPop = () => {
      if (navigated.current) return;
      navigated.current = true;
      navigate({ to: "/settings" });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [navigate]);

  const onSave = async () => {
    if (!name.trim()) return toast.error("Name is required");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return toast.error("Pick a valid date of birth");
    setBusy(true);
    try {
      await upsertMyProfile({ name, dob, gender, relationship_status: relationship, partner_label: partnerLabel, partner_name: partnerName || "" });
      toast.success("Profile updated");
      qc.invalidateQueries({ queryKey: ["me-couple"] });
      navigate({ to: "/settings" });
    } catch (e: any) {
      toast.error(e.message ?? "Failed to save");
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 console-grid opacity-30" />
      <div className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-ambient/20 blur-3xl" />

      <main className="relative mx-auto max-w-2xl px-4 pb-28 pt-6 safe-top">
        <div className="mb-5 mt-2 flex items-center justify-between">
          <Link to="/settings" className="inline-flex items-center gap-1.5 rounded-full border border-border bg-console/60 px-3 py-1.5 text-xs text-muted-foreground backdrop-blur hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </Link>
          <span className="text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">Edit Profile</span>
        </div>

        <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
          <User className="h-5 w-5 text-ambient" /> Edit profile
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">Update your personal information.</p>

        {!profile ? (
          <p className="mt-6 text-sm text-muted-foreground">No profile data available.</p>
        ) : (
          <form
            onSubmit={(e) => { e.preventDefault(); onSave(); }}
            className="mt-6 space-y-5 rounded-2xl border border-border bg-console/55 p-5 shadow-console backdrop-blur-xl"
          >
            <div className="grid gap-4 sm:grid-cols-2">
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

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="ghost" onClick={() => navigate({ to: "/settings" })} disabled={busy}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy} className="gap-2">
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                {busy ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="space-y-1.5">
      <span className="block text-[0.65rem] uppercase tracking-widest text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
