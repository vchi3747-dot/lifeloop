import { handleApi } from "./admin";
import { handleAuthorize, handleCallback, refreshExpiringTokens } from "./oauth";
import { handlePost, handleVerify } from "./webhook";
import type { Env } from "./types";

async function route(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname;

  // Instagram Login OAuth (public): start + callback.
  if (path === "/auth/instagram") {
    if (req.method === "GET") return handleAuthorize(req, env);
    return new Response("Method not allowed", { status: 405 });
  }
  if (path === "/auth/callback") {
    if (req.method === "GET") return handleCallback(req, env);
    return new Response("Method not allowed", { status: 405 });
  }

  // Meta webhook (public): verification handshake + signed event ingestion.
  if (path === "/webhook") {
    if (req.method === "GET") return handleVerify(req, env);
    if (req.method === "POST") return handlePost(req, env);
    return new Response("Method not allowed", { status: 405 });
  }

  // Admin API (session-protected inside handleApi).
  if (path === "/api" || path.startsWith("/api/")) {
    if (req.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: { Allow: "GET, POST, PUT, DELETE, OPTIONS" },
      });
    }
    return handleApi(req, env, path);
  }

  // Static assets are served before the Worker runs (assets-first binding);
  // anything that reaches here and looks like a page gets the SPA shell.
  if (req.method === "GET" || req.method === "HEAD") {
    return env.ASSETS.fetch(new URL("/index.html", url).toString());
  }

  return new Response("Not found", { status: 404 });
}

export default {
  fetch(req: Request, env: Env): Promise<Response> {
    return route(req, env);
  },

  // Daily cron: keep OAuth users' 60-day tokens alive (see oauth.ts).
  scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): void {
    ctx.waitUntil(refreshExpiringTokens(env));
  },
};
