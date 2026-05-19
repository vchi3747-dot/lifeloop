import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { Fingerprint, Lock, Delete } from "lucide-react";
import { toast } from "sonner";
import { biometricSupported, useApp, verifyBiometric } from "@/lib/app-store";

const PUBLIC_ROUTES = new Set(["/login"]);

export function AppGate({ children }: { children: React.ReactNode }) {
  const { isReady, auth, lock } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!isReady) return;
    const onPublic = PUBLIC_ROUTES.has(location.pathname);
    if (!auth.phone && !onPublic) {
      navigate({ to: "/login" });
    } else if (auth.phone && onPublic) {
      navigate({ to: "/" });
    }
  }, [isReady, auth.phone, location.pathname, navigate]);

  if (!isReady) {
    return <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">Loading…</div>;
  }

  const onPublic = PUBLIC_ROUTES.has(location.pathname);
  if (!auth.phone && !onPublic) return null;

  return (
    <>
      {children}
      {auth.phone && lock.locked && <LockOverlay />}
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
      <div className={`w-full max-w-sm rounded-3xl border border-border bg-console/70 p-6 shadow-console ${shake ? "animate-pulse" : ""}`}>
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
