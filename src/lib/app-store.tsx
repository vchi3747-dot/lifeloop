import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP" | "AED" | "JPY" | "AUD" | "CAD" | "SGD";

export const CURRENCIES: { code: CurrencyCode; symbol: string; name: string }[] = [
  { code: "INR", symbol: "₹", name: "Indian Rupee" },
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
  { code: "AED", symbol: "د.إ", name: "UAE Dirham" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen" },
  { code: "AUD", symbol: "A$", name: "Australian Dollar" },
  { code: "CAD", symbol: "C$", name: "Canadian Dollar" },
  { code: "SGD", symbol: "S$", name: "Singapore Dollar" },
];

export type ThemeId = "glass-dark" | "glass-light" | "neon-arcade" | "console-amber";

export const THEMES: { id: ThemeId; label: string; tagline: string }[] = [
  { id: "glass-dark", label: "Glass Dark", tagline: "Frosted navy · default gaming console" },
  { id: "glass-light", label: "Glass Light", tagline: "Frosted daylight glass" },
  { id: "neon-arcade", label: "Neon Arcade", tagline: "Magenta + cyan arcade pulse" },
  { id: "console-amber", label: "Console Amber", tagline: "Retro CRT amber-on-black" },
];

type AuthState = { user: User | null; session: Session | null; phone: string | null };
type LockState = { pin: string | null; biometricEnabled: boolean; locked: boolean };

type AppStore = {
  currency: CurrencyCode;
  symbol: string;
  setCurrency: (c: CurrencyCode) => void;
  theme: ThemeId;
  setTheme: (t: ThemeId) => void;
  auth: AuthState;
  signOut: () => Promise<void>;
  lock: LockState;
  setPin: (pin: string) => void;
  clearPin: () => void;
  setBiometricEnabled: (v: boolean) => void;
  lockApp: () => void;
  unlock: () => void;
  isReady: boolean;
};

const Ctx = createContext<AppStore | null>(null);
const STORAGE_KEY = "couple-copilot:v2";
const AUTH_SIGNAL_KEY = "couple-copilot:auth-signed-in";
const AUTH_SIGNAL_CHANNEL = "couple-copilot-auth";

type Persisted = {
  currency: CurrencyCode;
  theme: ThemeId;
  lock: { pin: string | null; biometricEnabled: boolean };
};

function loadPersisted(): Persisted | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Persisted;
  } catch {
    return null;
  }
}

function phoneFromUser(u: User | null): string | null {
  if (!u) return null;
  const meta = (u.user_metadata ?? {}) as { phone?: string };
  if (meta.phone) return `+${meta.phone}`;
  if (u.email?.endsWith("@couple.local")) return `+${u.email.split("@")[0]}`;
  return u.phone ?? null;
}

function broadcastSignedIn(session: Session | null) {
  if (typeof window === "undefined" || !session?.user) return;
  const payload = { type: "signed-in", ts: Date.now(), userId: session.user.id };
  try {
    window.localStorage.setItem(AUTH_SIGNAL_KEY, JSON.stringify(payload));
  } catch {
    /* ignore */
  }
  try {
    const channel = new BroadcastChannel(AUTH_SIGNAL_CHANNEL);
    channel.postMessage(payload);
    channel.close();
  } catch {
    /* ignore */
  }
}

function authStateFromSession(session: Session | null): AuthState {
  return {
    user: session?.user ?? null,
    session,
    phone: phoneFromUser(session?.user ?? null),
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [isReady, setReady] = useState(false);
  const [currency, setCurrencyState] = useState<CurrencyCode>("INR");
  const [theme, setThemeState] = useState<ThemeId>("glass-light");
  const [auth, setAuth] = useState<AuthState>({ user: null, session: null, phone: null });
  const [lock, setLock] = useState<LockState>({
    pin: null,
    biometricEnabled: false,
    locked: false,
  });

  useEffect(() => {
    const p = loadPersisted();
    if (p) {
      setCurrencyState(p.currency ?? "INR");
      setThemeState(p.theme ?? "glass-light");
      setLock({
        pin: p.lock?.pin ?? null,
        biometricEnabled: !!p.lock?.biometricEnabled,
        locked: !!p.lock?.pin,
      });
    }

    // Wire supabase session — listener first, then getSession.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_evt, session) => {
      setAuth(authStateFromSession(session));
      broadcastSignedIn(session);
    });

    const refreshStoredSession = () => {
      window.setTimeout(() => {
        void supabase.auth
          .getSession()
          .then(({ data }) => {
            setAuth(authStateFromSession(data.session));
          })
          .catch(() => {});
      }, 150);
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === AUTH_SIGNAL_KEY || event.key?.startsWith("sb-")) refreshStoredSession();
    };

    let broadcastChannel: BroadcastChannel | null = null;
    try {
      broadcastChannel = new BroadcastChannel(AUTH_SIGNAL_CHANNEL);
      broadcastChannel.onmessage = (event) => {
        if (event.data?.type === "signed-in") refreshStoredSession();
      };
    } catch {
      broadcastChannel = null;
    }

    window.addEventListener("storage", handleStorage);

    supabase.auth.getSession().then(({ data }) => {
      setAuth(authStateFromSession(data.session));
      broadcastSignedIn(data.session);
      setReady(true);
    });

    return () => {
      subscription.unsubscribe();
      broadcastChannel?.close();
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  useEffect(() => {
    if (!isReady) return;
    const payload: Persisted = {
      currency,
      theme,
      lock: { pin: lock.pin, biometricEnabled: lock.biometricEnabled },
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      /* ignore */
    }
  }, [currency, theme, lock.pin, lock.biometricEnabled, isReady]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    THEMES.forEach((t) => root.classList.remove(`theme-${t.id}`));
    root.classList.add(`theme-${theme}`);
  }, [theme]);

  const symbol = useMemo(
    () => CURRENCIES.find((c) => c.code === currency)?.symbol ?? "₹",
    [currency],
  );

  const setCurrency = useCallback((c: CurrencyCode) => setCurrencyState(c), []);
  const setTheme = useCallback((t: ThemeId) => setThemeState(t), []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setLock((l) => ({ ...l, locked: false }));
  }, []);

  const setPin = useCallback((pin: string) => setLock((l) => ({ ...l, pin, locked: false })), []);
  const clearPin = useCallback(
    () => setLock({ pin: null, biometricEnabled: false, locked: false }),
    [],
  );
  const setBiometricEnabled = useCallback(
    (v: boolean) => setLock((l) => ({ ...l, biometricEnabled: v })),
    [],
  );
  const lockApp = useCallback(() => setLock((l) => (l.pin ? { ...l, locked: true } : l)), []);
  const unlock = useCallback(() => setLock((l) => ({ ...l, locked: false })), []);

  const value: AppStore = {
    currency,
    symbol,
    setCurrency,
    theme,
    setTheme,
    auth,
    signOut,
    lock,
    setPin,
    clearPin,
    setBiometricEnabled,
    lockApp,
    unlock,
    isReady,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

export function useCurrencySymbol() {
  return useApp().symbol;
}

/** WebAuthn biometric helpers. */
export async function registerBiometric(userIdLabel: string): Promise<boolean> {
  if (typeof window === "undefined" || !window.PublicKeyCredential) return false;
  try {
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const userId = new TextEncoder().encode(userIdLabel);
    const cred = await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: "Couple Copilot" },
        user: { id: userId, name: userIdLabel, displayName: userIdLabel },
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },
          { type: "public-key", alg: -257 },
        ],
        authenticatorSelection: {
          userVerification: "required",
          authenticatorAttachment: "platform",
        },
        timeout: 60_000,
        attestation: "none",
      },
    });
    if (cred && "rawId" in cred) {
      const rawId = btoa(
        String.fromCharCode(...new Uint8Array((cred as PublicKeyCredential).rawId)),
      );
      window.localStorage.setItem("couple-copilot:biocred", rawId);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function verifyBiometric(): Promise<boolean> {
  if (typeof window === "undefined" || !window.PublicKeyCredential) return false;
  try {
    const stored = window.localStorage.getItem("couple-copilot:biocred");
    if (!stored) return false;
    const rawId = Uint8Array.from(atob(stored), (c) => c.charCodeAt(0));
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [{ id: rawId, type: "public-key" }],
        userVerification: "required",
        timeout: 60_000,
      },
    });
    return !!assertion;
  } catch {
    return false;
  }
}

export function biometricSupported(): boolean {
  return typeof window !== "undefined" && !!window.PublicKeyCredential;
}
