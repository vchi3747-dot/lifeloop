import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

function generateInviteCode(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no confusing chars
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export const getMe = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    // Use admin client to read self profile incl. phone/dob (column-level RLS
    // hides these from the regular authenticated role).
    const { data: profile, error } = await supabaseAdmin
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
        .select("id, name, avatar_url, partner_label, gender, chat_status")
        .eq("couple_id", profile.couple_id)
        .neq("id", userId)
        .maybeSingle();
      partner = p;
    }
    return { profile, couple, partner };
  });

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

export const upsertMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => profileSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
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
  });

export const createCouple = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;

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

    const { error: mErr } = await supabase.from("couple_members").insert({
      couple_id: couple.id,
      user_id: userId,
      role: "initiator",
    });
    if (mErr) throw new Error(mErr.message);

    await supabaseAdmin.from("profiles").update({ couple_id: couple.id }).eq("id", userId);

    return { couple };
  });

export const joinCouple = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ code: z.string().trim().min(4).max(12) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const code = data.code.toUpperCase();

    const { data: couple, error } = await supabaseAdmin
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
        await supabaseAdmin.from("profiles").update({ couple_id: null }).eq("id", userId);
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

    await supabaseAdmin.from("profiles").update({ couple_id: couple.id }).eq("id", userId);
    await supabase
      .from("couples")
      .update({ status: "active", invite_code: null })
      .eq("id", couple.id);

    return { couple_id: couple.id };
  });

export const leaveCouple = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    await supabase.from("couple_members").delete().eq("user_id", userId);
    await supabaseAdmin.from("profiles").update({ couple_id: null }).eq("id", userId);
    return { ok: true };
  });

export const setChatStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ status: z.string().trim().max(60).nullable() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const value = data.status && data.status.length > 0 ? data.status : null;
    const { error } = await supabase.from("profiles").update({ chat_status: value }).eq("id", userId);
    if (error) throw new Error(error.message);
    return { ok: true, status: value };
  });
