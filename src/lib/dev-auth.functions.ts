import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const DEV_OTP = "363747";

/**
 * Dev backdoor: if the user enters DEV_OTP, mint a real magic-link token
 * for that email via the admin client. The browser then verifies the
 * returned token_hash to obtain a real session — no SMTP/email required.
 */
export const devBypassOtp = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z.object({
      email: z.string().trim().email().max(255),
      otp: z.string().min(4).max(8),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    if (data.otp !== DEV_OTP) {
      throw new Error("Invalid dev code");
    }

    // Ensure the user exists (idempotent).
    const { data: list } = await supabaseAdmin.auth.admin.listUsers();
    const exists = list?.users?.some((u) => u.email?.toLowerCase() === data.email.toLowerCase());
    if (!exists) {
      await supabaseAdmin.auth.admin.createUser({
        email: data.email,
        email_confirm: true,
      });
    }

    const { data: link, error } = await supabaseAdmin.auth.admin.generateLink({
      type: "magiclink",
      email: data.email,
    });
    if (error) throw error;

    const tokenHash = link?.properties?.hashed_token;
    if (!tokenHash) throw new Error("Failed to mint dev token");

    return { tokenHash };
  });
