import { supabase } from "@/integrations/supabase/client";

// Mock phone-OTP UX backed by real Cloud accounts.
// Email shim: `${normalizedPhone}@couple.local`
// Password shim: deterministic hash of phone — enables signIn after signUp without storing.
// Swap to supabase.auth.signInWithOtp({ phone }) later for real SMS.

export function normalizePhone(country: string, phone: string): string {
  const digits = (country + phone).replace(/\D/g, "");
  return digits;
}

export function phoneToEmail(normalized: string): string {
  return `${normalized}@couple.local`;
}

async function phoneToPassword(normalized: string): Promise<string> {
  // Deterministic password derived from phone + app pepper.
  const data = new TextEncoder().encode(`couple-copilot::${normalized}::v1`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function signInOrUpWithPhone(normalized: string): Promise<{ created: boolean }> {
  const email = phoneToEmail(normalized);
  const password = await phoneToPassword(normalized);

  // Try sign-in first.
  const signIn = await supabase.auth.signInWithPassword({ email, password });
  if (!signIn.error) return { created: false };

  // Fall back to sign-up; auto-confirm is enabled.
  const signUp = await supabase.auth.signUp({
    email,
    password,
    options: { data: { phone: normalized } },
  });
  if (signUp.error) throw signUp.error;

  // If session not returned (rare with auto-confirm), sign in.
  if (!signUp.data.session) {
    const retry = await supabase.auth.signInWithPassword({ email, password });
    if (retry.error) throw retry.error;
  }
  return { created: true };
}

export async function signOut() {
  await supabase.auth.signOut();
}
