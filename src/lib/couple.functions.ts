import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUserId } from "@/lib/auth";
import { createCoupleEncryption } from "@/lib/encryption";

function generateInviteCode(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no confusing chars
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export async function getMe() {
  const userId = await getCurrentUserId();
  // Use regular client with RLS — some columns (phone, dob) may be column-level restricted
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);

  let couple = null;
  let partner = null;
  if (profile?.couple_id) {
    const { data: c } = await supabase
      .from("couples")
      .select("*")
      .eq("id", profile.couple_id)
      .maybeSingle();
    couple = c;
    const { data: p } = await supabase
      .from("profiles")
      .select("id, name, avatar_url, partner_label, gender, chat_status, dob")
      .eq("couple_id", profile.couple_id)
      .neq("id", userId)
      .maybeSingle();
    partner = p;
  }
  return { profile, couple, partner };
}

function titleCase(s: string): string {
  return s
    .trim()
    .toLocaleLowerCase()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((w) => w.split(/([-'])/).map((p) => (p === "-" || p === "'" ? p : p.charAt(0).toLocaleUpperCase() + p.slice(1))).join(""))
    .join(" ");
}

const profileSchema = z.object({
  name: z.string().trim().min(1).max(80).transform(titleCase),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  gender: z.enum(["male", "female", "other", "prefer_not_to_say"]),
  relationship_status: z.enum(["married", "unmarried"]),
  partner_label: z.enum(["spouse", "girlfriend", "boyfriend", "partner"]),
  partner_name: z.string().trim().max(80).optional().or(z.literal("")).transform((v) => (v ? titleCase(v) : v)),
});

export async function upsertMyProfile(input: {
  name: string;
  dob: string;
  gender: "male" | "female" | "other" | "prefer_not_to_say";
  relationship_status: "married" | "unmarried";
  partner_label: "spouse" | "girlfriend" | "boyfriend" | "partner";
  partner_name?: string;
}) {
  const data = profileSchema.parse(input);
  const userId = await getCurrentUserId();
  const { error } = await supabase
    .from("profiles")
    .update({
      name: data.name,
      dob: data.dob,
      gender: data.gender,
      relationship_status: data.relationship_status,
      partner_label: data.partner_label,
      partner_name: data.partner_name || null,
      onboarded_at: new Date().toISOString(),
    })
    .eq("id", userId);
  if (error) throw new Error(error.message);
  return { ok: true };
}

/**
 * Ensure the current user has a couple (creates a personal one if none exists).
 * This allows single users to use all features (tasks, wishes, reminders, money)
 * without being linked to a partner. Only chat requires an active couple.
 */
export async function ensureCouple(): Promise<string> {
  const userId = await getCurrentUserId();

  const { data: me } = await supabase
    .from("profiles")
    .select("couple_id")
    .eq("id", userId)
    .maybeSingle();
  if (me?.couple_id) return me.couple_id as string;

  // Create a personal couple
  const { data: couple, error } = await supabase
    .from("couples")
    .insert({
      status: "pending",
      created_by: userId,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);

  const { error: mErr } = await supabase.from("couple_members").insert({
    couple_id: couple.id,
    user_id: userId,
    role: "initiator",
  });
  if (mErr) throw new Error(mErr.message);

  const { error: pErr } = await supabase.from("profiles").update({ couple_id: couple.id }).eq("id", userId);
  if (pErr) throw new Error(pErr.message);

  return couple.id as string;
}

export async function createCouple() {
  const userId = await getCurrentUserId();

  const { data: me } = await supabase
    .from("profiles")
    .select("couple_id")
    .eq("id", userId)
    .maybeSingle();
  if (me?.couple_id) {
    const { data: existing } = await supabase
      .from("couples")
      .select("*")
      .eq("id", me.couple_id)
      .maybeSingle();
    // If existing couple has no invite code, generate one
    if (existing && !existing.invite_code) {
      const invite_code = generateInviteCode();
      const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      // Also generate encryption keys if not already set
      const updates: { invite_code: string; invite_expires_at: string; encryption_salt?: string; encrypted_key?: string } = { invite_code, invite_expires_at: expires };
      if (!existing.encryption_salt || !existing.encrypted_key) {
        const enc = await createCoupleEncryption(existing.id);
        updates.encryption_salt = enc.encryption_salt;
        updates.encrypted_key = enc.encrypted_key;
      }
      await supabase
        .from("couples")
        .update(updates)
        .eq("id", existing.id);
      return { couple: { ...existing, ...updates } };
    }
    return { couple: existing };
  }

  const invite_code = generateInviteCode();
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data: couple, error } = await supabase
    .from("couples")
    .insert({
      invite_code,
      invite_expires_at: expires,
      status: "pending",
      created_by: userId,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);

  // Generate encryption keys for message at-rest encryption
  const enc = await createCoupleEncryption(couple.id);
  const { error: encErr } = await supabase
    .from("couples")
    .update({ encryption_salt: enc.encryption_salt, encrypted_key: enc.encrypted_key })
    .eq("id", couple.id);
  if (encErr) throw new Error(encErr.message);

  const { error: mErr } = await supabase.from("couple_members").insert({
    couple_id: couple.id,
    user_id: userId,
    role: "initiator",
  });
  if (mErr) throw new Error(mErr.message);

  // Use regular client to update own profile (RLS allows updating own record)
  const { error: pErr } = await supabase.from("profiles").update({ couple_id: couple.id }).eq("id", userId);
  if (pErr) throw new Error(pErr.message);

  return { couple };
}

export async function joinCouple(input: { code: string }) {
  const data = z.object({ code: z.string().trim().min(4).max(12) }).parse(input);
  const userId = await getCurrentUserId();
  const code = data.code.toUpperCase();

  const { data: couple, error } = await supabase
    .from("couples")
    .select("*")
    .eq("invite_code", code)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!couple) throw new Error("Invite code not found");
  if (couple.invite_expires_at && new Date(couple.invite_expires_at) < new Date()) {
    throw new Error("Invite code expired");
  }
  if (couple.created_by === userId) {
    throw new Error("That's your own invite code — share it with your partner");
  }

  // If user already has a pending solo couple, clean it up so they can join their partner's
  const { data: me } = await supabase
    .from("profiles")
    .select("couple_id")
    .eq("id", userId)
    .maybeSingle();
  if (me?.couple_id && me.couple_id !== couple.id) {
    const { count: myCount } = await supabase
      .from("couple_members")
      .select("*", { count: "exact", head: true })
      .eq("couple_id", me.couple_id);
    if ((myCount ?? 0) <= 1) {
      await supabase.from("couple_members").delete().eq("user_id", userId);
      await supabase.from("profiles").update({ couple_id: null }).eq("id", userId);
    } else {
      throw new Error("You're already in an active couple. Leave it first.");
    }
  }

  const { count } = await supabase
    .from("couple_members")
    .select("*", { count: "exact", head: true })
    .eq("couple_id", couple.id);
  if ((count ?? 0) >= 2) throw new Error("This couple is already full");

  const { error: mErr } = await supabase.from("couple_members").insert({
    couple_id: couple.id,
    user_id: userId,
    role: "partner",
  });
  if (mErr) throw new Error(mErr.message);

  await supabase.from("profiles").update({ couple_id: couple.id }).eq("id", userId);
  await supabase
    .from("couples")
    .update({ status: "active", invite_code: null })
    .eq("id", couple.id);

  return { couple_id: couple.id };
}

export async function leaveCouple() {
  const userId = await getCurrentUserId();
  await supabase.from("couple_members").delete().eq("user_id", userId);
  await supabase.from("profiles").update({ couple_id: null }).eq("id", userId);
  return { ok: true };
}

export async function regenerateInviteCode() {
  const userId = await getCurrentUserId();
  const { data: me } = await supabase
    .from("profiles")
    .select("couple_id")
    .eq("id", userId)
    .maybeSingle();
  if (!me?.couple_id) throw new Error("No couple found");

  const invite_code = generateInviteCode();
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const { error } = await supabase
    .from("couples")
    .update({ invite_code, invite_expires_at: expires })
    .eq("id", me.couple_id);
  if (error) throw new Error(error.message);
  return { invite_code };
}

export async function deleteAccount(otp: string) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) throw new Error("No email found for this account");

  // Step 1: Verify OTP to confirm intent
  const { error: otpError } = await supabase.auth.verifyOtp({
    email: user.email,
    token: otp,
    type: "email",
  });
  if (otpError) throw new Error("Invalid or expired verification code");

  // Step 2: Call the SQL function that handles deletion
  const { error } = await supabase.rpc("delete_current_user");
  if (error) throw new Error(error.message);

  // Step 3: Sign out (session is now invalid)
  await supabase.auth.signOut();
  return { ok: true };
}

export async function updateEmail(newEmail: string) {
  const data = z.object({ email: z.string().email() }).parse({ email: newEmail });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) throw new Error("No email found for this account");
  if (user.email === data.email) throw new Error("New email is the same as current email");

  // Call Supabase updateUser to send verification to the new email
  const { error } = await supabase.auth.updateUser({ email: data.email });
  if (error) throw new Error(error.message);
  return { ok: true, message: "Verification email sent to " + data.email };
}

export async function setChatStatus(input: { status: string | null }) {
  const data = z.object({ status: z.string().trim().max(60).nullable() }).parse(input);
  const userId = await getCurrentUserId();
  const value = data.status && data.status.length > 0 ? data.status : null;
  const { error } = await supabase.from("profiles").update({ chat_status: value }).eq("id", userId);
  if (error) throw new Error(error.message);
  return { ok: true, status: value };
}

export async function updateCoupleRelationDate(input: { relationStartedOn: string | null }) {
  const data = z.object({ relationStartedOn: z.string().nullable() }).parse(input);
  const userId = await getCurrentUserId();
  const { data: me } = await supabase
    .from("profiles")
    .select("couple_id")
    .eq("id", userId)
    .maybeSingle();
  if (!me?.couple_id) throw new Error("No couple found");
  const { error } = await supabase
    .from("couples")
    .update({ relation_started_on: data.relationStartedOn })
    .eq("id", me.couple_id);
  if (error) throw new Error(error.message);
  return { ok: true };
}
