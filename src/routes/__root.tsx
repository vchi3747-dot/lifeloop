import { Outlet, Link, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { Toaster } from "sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, useEffect } from "react";

import appCss from "../styles.css?url";
import { AppProvider } from "@/lib/app-store";
import { AppGate } from "@/components/AppGate";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content" },
      { title: "Couple Private Life Dashboard" },
      { name: "description", content: "A private shared dashboard for couples to organize dates, tasks, wishlists, notes, and important decisions." },
      { name: "author", content: "Couple Copilot" },
      { property: "og:title", content: "Couple Private Life Dashboard" },
      { property: "og:description", content: "A private shared dashboard for couples to organize dates, tasks, wishlists, notes, and important decisions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:site", content: "@Lovable" },
      { name: "twitter:title", content: "Couple Private Life Dashboard" },
      { name: "twitter:description", content: "A private shared dashboard for couples to organize dates, tasks, wishlists, notes, and important decisions." },
      { property: "og:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/b23fe248-e1c6-4f10-bbe7-d3d4957ee53a" },
      { name: "twitter:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/b23fe248-e1c6-4f10-bbe7-d3d4957ee53a" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Dancing+Script:wght@400;500;600;700&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 0, refetchOnWindowFocus: true, refetchOnMount: true } },
  }));

  // Register service worker (in production / published app only)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    let inIframe = false;
    try { inIframe = window.self !== window.top; } catch { inIframe = true; }

    const host = window.location.hostname;
    const isPreviewHost =
      host.includes("id-preview--") ||
      host.includes("lovableproject.com") ||
      host.includes("lovable.dev") ||
      host === "localhost" ||
      host === "127.0.0.1";

    if (inIframe || isPreviewHost) {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        regs.forEach((r) => r.unregister());
      }).catch(() => {});
      return;
    }

    const onLoad = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    };
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
  }, []);

  // Android hardware back button: navigate back or exit the app
  useEffect(() => {
    if (typeof window === "undefined") return;
    let unregister: (() => void) | null = null;
    let doubleBackTimer: ReturnType<typeof setTimeout> | null = null;

    // Dynamically import Capacitor App — only available inside a Capacitor build
    import("@capacitor/app").then(({ App }) => {
      App.addListener("backButton", ({ canGoBack }) => {
        if (canGoBack) {
          // Pop the history entry — triggers popstate handlers in pages
          // (closing dialogs/overlays in index.tsx, navigating home in settings.tsx)
          window.history.back();
        } else {
          // No more pages — double-tap to exit
          if (doubleBackTimer) {
            clearTimeout(doubleBackTimer);
            doubleBackTimer = null;
            App.exitApp();
          } else {
            doubleBackTimer = setTimeout(() => {
              doubleBackTimer = null;
            }, 2000);
            // Show a subtle toast or just rely on the system behavior
            import("sonner").then(({ toast }) => {
              toast.info("Press back again to exit", { duration: 2000 });
            }).catch(() => {});
          }
        }
      }).then((listener) => {
        unregister = () => { listener.remove(); };
      }).catch(() => {});
    }).catch(() => {
      // Capacitor not available (running in browser) — ignore
    });

    return () => {
      unregister?.();
      if (doubleBackTimer) clearTimeout(doubleBackTimer);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <AppGate>
          <Outlet />
        </AppGate>
        <Toaster theme="dark" position="top-center" richColors offset="calc(env(safe-area-inset-top, 0px) + 16px)" />
      </AppProvider>
    </QueryClientProvider>
  );
}
