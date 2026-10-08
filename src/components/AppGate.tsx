import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Fingerprint, Lock, Delete, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { biometricSupported, useApp, verifyBiometric } from "@/lib/app-store";
import { registerForPushNotifications, unregisterPushToken } from "@/lib/push-notifications";
import { getMe } from "@/lib/couple.functions";
import { supabase } from "@/integrations/supabase/client";
import { SplashScreen } from "@/components/SplashScreen";
import { Capacitor } from "@capacitor/core";

const PUBLIC_ROUTES = new Set(["/login", "/privacy-policy", "/detailingtechies"]);
const ONBOARDING_ROUTE = "/onboarding";

export function AppGate({ children }: { children: React.ReactNode }) {
  const { isReady, auth, lock } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();
  const [showSplash, setShowSplash] = useState(() => {
    // Only show splash on first visit in this session
    if (typeof window === "undefined") return false;
    return !sessionStorage.getItem("lyfelon-splash-seen");
  });

  // Hide splash after app is ready (only on first load)
  useEffect(() => {
    if (isReady && showSplash) {
      const timer = setTimeout(() => {
        setShowSplash(false);
        try {
          sessionStorage.setItem("lyfelon-splash-seen", "1");
        } catch {
          // sessionStorage unavailable (private mode) — splash will just show again
        }
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [isReady, showSplash]);

  // Invalidate queries on auth change.
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      qc.invalidateQueries();
    });
    return () => subscription.unsubscribe();
  }, [qc]);

  const onPublic = PUBLIC_ROUTES.has(location.pathname);
  const onOnboarding = location.pathname.startsWith(ONBOARDING_ROUTE);

  const { data: me, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => getMe(),
    enabled: isReady && !!auth.user,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!isReady) return;
    if (!auth.user && !onPublic) {
      navigate({ to: "/login" });
      return;
    }
    if (auth.user && onPublic && location.pathname !== "/detailingtechies") {
      navigate({ to: "/" });
      return;
    }
    if (auth.user && me) {
      // Onboarding requires the profile. Couple linking is always shown during onboarding
      // (skip option provided in CoupleStep, pair later from Settings → Couple).
      const needsOnboarding = !me.profile?.onboarded_at;
      if (needsOnboarding && !onOnboarding) {
        navigate({ to: "/onboarding" });
      }
      // NOTE: We intentionally removed the redirect away from /onboarding so that
      // completing the profile step doesn't skip the couple-linking page.
    }
  }, [isReady, auth.user, me, location.pathname, onPublic, onOnboarding, navigate]);

  // Register for push notifications when user is authenticated
  // authenticated  useEffect(() => {
  //     if (isReady && auth.user && !onPublic) {
  //       registerForPushNotifications(auth.user.id);
  //     }
  //     return () => { if (onPublic) unregisterPushToken(); };
  //   }, [isReady, auth.user, onPublic]);

  // import { Capacitor } from "@capacitor/core";

  // Register for push notifications when user is authenticated
  useEffect(() => {
    if (isReady && auth.user && !onPublic && Capacitor.isNativePlatform()) {
      registerForPushNotifications(auth.user.id);
    }

    return () => {
      if (onPublic && Capacitor.isNativePlatform()) {
        unregisterPushToken();
      }
    };
  }, [isReady, auth.user, onPublic]);

  // Show splash screen during initial load
  if (showSplash && !onPublic) {
    return <SplashScreen />;
  }

  if (!isReady || (auth.user && isLoading && !onPublic)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin text-ambient" />
      </div>
    );
  }

  if (!auth.user && !onPublic) return null;

  return (
    <>
      {children}
      {auth.user && lock.locked && <LockOverlay />}
    </>
  );
}

function LockOverlay() {
  const { lock, unlock } = useApp();
  const [entry, setEntry] = useState("");
  const [shake, setShake] = useState(false);

  const append = (d: string) => {
    if (entry.length >= 6) return;
    const next = entry + d;
    setEntry(next);
    if (next.length === (lock.pin?.length ?? 4)) {
      if (next === lock.pin) {
        unlock();
        setEntry("");
        toast.success("Unlocked");
      } else {
        setShake(true);
        setTimeout(() => {
          setShake(false);
          setEntry("");
        }, 450);
      }
    }
  };

  const back = () => setEntry((e) => e.slice(0, -1));

  const tryBio = async () => {
    const ok = await verifyBiometric();
    if (ok) {
      unlock();
      toast.success("Biometric unlocked");
    } else {
      toast.error("Biometric not recognised");
    }
  };

  const len = lock.pin?.length ?? 6;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/85 backdrop-blur-xl">
      <div
        className={`w-full max-w-sm rounded-3xl border border-border bg-console/70 p-6 shadow-console ${shake ? "animate-pulse" : ""}`}
      >
        <div className="mb-4 flex flex-col items-center gap-2">
          <div className="rounded-full border border-ambient/40 bg-ambient-dim p-3 shadow-glow">
            <Lock className="h-5 w-5 text-ambient" />
          </div>
          <h2 className="text-lg font-semibold">App locked</h2>
          <p className="text-xs text-muted-foreground">Enter your PIN to continue</p>
        </div>
        <div className="mb-5 flex justify-center gap-3">
          {Array.from({ length: len }).map((_, i) => (
            <span
              key={i}
              className={`h-3.5 w-3.5 rounded-full border ${i < entry.length ? "border-ambient bg-ambient shadow-glow" : "border-border"}`}
            />
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
            <button
              key={d}
              onClick={() => append(d)}
              className="rounded-2xl border border-border bg-background/40 py-4 text-lg font-semibold tabular-nums backdrop-blur hover:bg-panel-hover hover:border-ambient/45"
            >
              {d}
            </button>
          ))}
          <button
            onClick={tryBio}
            disabled={!biometricSupported()}
            className="rounded-2xl border border-border bg-background/40 py-4 text-ambient backdrop-blur hover:bg-panel-hover disabled:opacity-40"
            aria-label="Biometric unlock"
          >
            <Fingerprint className="mx-auto h-5 w-5" />
          </button>
          <button
            onClick={() => append("0")}
            className="rounded-2xl border border-border bg-background/40 py-4 text-lg font-semibold tabular-nums backdrop-blur hover:bg-panel-hover hover:border-ambient/45"
          >
            0
          </button>
          <button
            onClick={back}
            className="rounded-2xl border border-border bg-background/40 py-4 text-muted-foreground backdrop-blur hover:bg-panel-hover"
            aria-label="Delete"
          >
            <Delete className="mx-auto h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
