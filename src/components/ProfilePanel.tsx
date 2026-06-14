import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Settings, User, Heart, ArrowRight, ShieldCheck, Palette, Mail, LogOut } from "lucide-react";
import { CURRENCIES, THEMES, useApp } from "@/lib/app-store";
import { getMe } from "@/lib/couple.functions";

export function ProfilePanel() {
  const app = useApp();
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({ queryKey: ["me-couple"], queryFn: () => getMe() });
  const profile = data?.profile as any;
  const couple = data?.couple as any;
  const partner = data?.partner as any;
  const email = app.auth.user?.email ?? app.auth.phone ?? "—";

  const goToEditProfile = () => navigate({ to: "/settings/profile/edit" });

  return (
    <div className="flex flex-col gap-4 pb-24">
      {/* Profile Header Card */}
      <section
        className="rise-in rounded-2xl bg-console p-1 shadow-console"
        style={{ animationDelay: "40ms" }}
      >
        <div className="rounded-xl border border-border bg-panel p-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-ambient/40 bg-ambient-dim text-ambient text-lg font-semibold shadow-glow">
              {(profile?.name || app.auth.user?.email || "U").charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              {isLoading ? (
                <div className="space-y-2">
                  <div className="h-4 w-32 animate-pulse rounded-md bg-background/40" />
                  <div className="h-3 w-48 animate-pulse rounded-md bg-background/30" />
                </div>
              ) : (
                <>
                  <p className="text-lg font-semibold text-foreground">
                    {profile?.name || "You"}
                  </p>
                  <p className="text-sm text-muted-foreground truncate">{email}</p>
                  {partner && (
                    <p className="mt-0.5 text-xs text-ambient">
                      <Heart className="mr-1 inline h-3 w-3" />
                      {partner.name || "Partner"} · Connected
                    </p>
                  )}
                  {couple && !partner && (
                    <p className="mt-0.5 text-xs text-amber-400">Waiting for partner to join</p>
                  )}
                </>
              )}
            </div>
            <Link
              to="/settings"
              className="inline-flex items-center gap-1.5 rounded-xl border border-ambient/40 bg-ambient-dim px-3 py-2 text-xs font-semibold text-ambient shadow-glow transition hover:brightness-110"
            >
              <Settings className="h-3.5 w-3.5" /> All settings <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </section>

      {/* Quick links grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={goToEditProfile}
          className="flex flex-col gap-1.5 rounded-xl border border-border bg-panel p-3 text-left transition hover:border-ambient/40 hover:bg-ambient-dim/20"
        >
          <span className="flex items-center gap-2">
            <span className="rounded-full border border-ambient/30 bg-ambient-dim p-1.5 text-ambient">
              <User className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold text-foreground">Edit profile</span>
          </span>
          <p className="text-xs text-muted-foreground/80">Name, DOB, partner details</p>
        </button>
        <QuickLink
          icon={<Heart className="h-4 w-4" />}
          label="Partner"
          description={partner ? "Manage couple" : "Connect with partner"}
          to="/settings"
        />
        <QuickLink
          icon={<ShieldCheck className="h-4 w-4" />}
          label="Security"
          description={`${app.lock.pin ? "PIN set" : "No PIN"} · ${app.lock.biometricEnabled ? "Bio enabled" : "Bio off"}`}
          to="/settings"
        />
        <QuickLink
          icon={<Palette className="h-4 w-4" />}
          label="Preferences"
          description={`${CURRENCIES.find((c) => c.code === app.currency)?.symbol ?? app.currency} · ${THEMES.find((t) => t.id === app.theme)?.label ?? app.theme}`}
          to="/settings"
        />
        <QuickLink
          icon={<Mail className="h-4 w-4" />}
          label="Account"
          description="Email, sign out, delete"
          to="/settings"
        />
        <button
          type="button"
          onClick={() => app.signOut()}
          className="flex flex-col gap-1.5 rounded-xl border border-border bg-panel p-3 transition hover:border-destructive/40 hover:bg-destructive/5"
        >
          <span className="flex items-center gap-2">
            <span className="rounded-full border border-destructive/30 bg-destructive/10 p-1.5 text-destructive">
              <LogOut className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold text-foreground">Sign out</span>
          </span>
          <p className="text-xs text-muted-foreground/80">Log out of this device</p>
        </button>
      </div>
    </div>
  );
}

function QuickLink({
  icon,
  label,
  description,
  to,
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
  to: string;
}) {
  return (
    <Link
      to={to}
      className="flex flex-col gap-1.5 rounded-xl border border-border bg-panel p-3 transition hover:border-ambient/40 hover:bg-ambient-dim/20"
    >
      <span className="flex items-center gap-2">
        <span className="rounded-full border border-ambient/30 bg-ambient-dim p-1.5 text-ambient">
          {icon}
        </span>
        <span className="text-sm font-semibold text-foreground">{label}</span>
      </span>
      <p className="text-xs text-muted-foreground/80">{description}</p>
    </Link>
  );
}
