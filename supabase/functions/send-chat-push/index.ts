// Supabase Edge Function: send-chat-push
// Called by a database trigger when a new message is inserted.
// Sends an FCM push notification to the recipient (partner).

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const FCM_API_URL = "https://fcm.googleapis.com/v1/projects";

interface MessagePayload {
  record: {
    id: string;
    couple_id: string;
    sender_id: string;
    body: string;
    created_at: string;
  };
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Only accept POST
    if (req.method !== "POST") {
      return new Response("Method not allowed", { status: 405, headers: corsHeaders });
    }

    const payload: MessagePayload = await req.json();
    const { record } = payload;

    if (!record?.couple_id || !record?.sender_id || !record?.body) {
      return new Response("Invalid payload", { status: 400, headers: corsHeaders });
    }

    // Get service role key from env
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const fcmServiceAccountKey = Deno.env.get("FCM_SERVICE_ACCOUNT_KEY")!;

    if (!fcmServiceAccountKey) {
      console.error("[send-chat-push] FCM_SERVICE_ACCOUNT_KEY not set");
      return new Response("FCM not configured", { status: 500, headers: corsHeaders });
    }

    // Create admin client to query partner's tokens
    const admin = createClient(supabaseUrl, serviceRoleKey);

    // Find the partner's user_id from couple_members
    const { data: members, error: memberErr } = await admin
      .from("couple_members")
      .select("user_id")
      .eq("couple_id", record.couple_id)
      .neq("user_id", record.sender_id);

    if (memberErr || !members?.length) {
      console.log("[send-chat-push] No partner found or error:", memberErr);
      return new Response("No partner", { status: 200, headers: corsHeaders });
    }

    const partnerId = members[0].user_id;

    // Get partner's FCM tokens
    const { data: tokens, error: tokenErr } = await admin
      .from("fcm_tokens")
      .select("token")
      .eq("user_id", partnerId);

    if (tokenErr || !tokens?.length) {
      console.log("[send-chat-push] No tokens for partner:", partnerId);
      return new Response("No tokens", { status: 200, headers: corsHeaders });
    }

    // Get sender's name for notification body
    const { data: senderProfile } = await admin
      .from("profiles")
      .select("name")
      .eq("id", record.sender_id)
      .maybeSingle();

    const senderName = senderProfile?.name || "Someone";
    // Body is now encrypted at rest — send a generic notification instead

    // Get FCM access token using service account key
    const serviceAccount = JSON.parse(fcmServiceAccountKey);

    // Exchange service account for access token
    const now = Math.floor(Date.now() / 1000);
    const header = {
      alg: "RS256",
      typ: "JWT",
    };
    const claimSet = {
      iss: serviceAccount.client_email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    };

    // Sign JWT with service account private key
    const encoder = new TextEncoder();
    const base64url = (data: string) =>
      btoa(data).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

    const headerB64 = base64url(JSON.stringify(header));
    const claimSetB64 = base64url(JSON.stringify(claimSet));
    const signingInput = `${headerB64}.${claimSetB64}`;

    // Import private key for signing
    const pemKey = serviceAccount.private_key;
    const pemBody = pemKey
      .replace("-----BEGIN PRIVATE KEY-----", "")
      .replace("-----END PRIVATE KEY-----", "")
      .replace(/\s/g, "");

    const binaryKey = Uint8Array.from(atob(pemBody), (c) => c.charCodeAt(0));
    const cryptoKey = await crypto.subtle.importKey(
      "pkcs8",
      binaryKey,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["sign"],
    );

    const signature = await crypto.subtle.sign(
      "RSASSA-PKCS1-v1_5",
      cryptoKey,
      encoder.encode(signingInput),
    );

    const jwt = `${signingInput}.${base64url(String.fromCharCode(...new Uint8Array(signature)))}`;

    // Get access token
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
    });

    if (!tokenRes.ok) {
      console.error("[send-chat-push] Failed to get access token:", await tokenRes.text());
      return new Response("Token exchange failed", { status: 500, headers: corsHeaders });
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;

    // Send FCM message to each token
    const projectId = serviceAccount.project_id;
    let sentCount = 0;

    for (const { token } of tokens) {
      try {
        const fcmPayload = {
          message: {
            token,
            notification: {
              title: senderName,
              body: `New message from ${senderName}`,
            },
            android: {
              notification: {
                channel_id: "lyfelon_messages",
                sound: "default",
              },
            },
            data: {
              type: "chat_message",
              sender_id: record.sender_id,
              couple_id: record.couple_id,
              message_id: record.id,
            },
          },
        };

        const fcmRes = await fetch(
          `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(fcmPayload),
          },
        );

        if (fcmRes.ok) {
          sentCount++;
        } else {
          const errBody = await fcmRes.text();
          console.error(`[send-chat-push] FCM error for token:`, errBody);

          // If token is invalid, remove it
          if (fcmRes.status === 404 || errBody.includes("UNREGISTERED")) {
            await admin.from("fcm_tokens").delete().eq("token", token);
          }
        }
      } catch (e) {
        console.error("[send-chat-push] Error sending to token:", e);
      }
    }

    console.log(`[send-chat-push] Sent ${sentCount}/${tokens.length} notifications`);
    return new Response(JSON.stringify({ sent: sentCount }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("[send-chat-push] Unexpected error:", e);
    return new Response("Internal error", { status: 500, headers: corsHeaders });
  }
});
