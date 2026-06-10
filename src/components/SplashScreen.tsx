import { Loader2 } from "lucide-react";

export function SplashScreen() {
  return (
    <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 console-grid opacity-30" />
      <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-ambient/25 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-0 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />

      <img
        src="/logo.png"
        alt="Lyfelon logo"
        className="mb-0 h-20 w-20 object-contain"
      />
      <img
        src="/lyfelon.png"
        alt="Lyfelon"
        className="-mt-10 h-45 w-auto object-contain"
      />
      <p className="mt-6 text-sm text-muted-foreground uppercase tracking-[0.3em]">
        Loading…
      </p>
      <Loader2 className="mt-4 h-5 w-5 animate-spin text-ambient" />
    </div>
  );
}
