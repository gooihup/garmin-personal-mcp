import type { VercelRequest, VercelResponse } from "@vercel/node";
import crypto from "node:crypto";
import { createAuthCode } from "../src/oauth.js";

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === "GET") {
    const { redirect_uri, state, code_challenge, code_challenge_method } =
      req.query;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(200).send(`<!DOCTYPE html>
<html>
<head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Authorize Garmin MCP</title></head>
<body style="font-family:system-ui;max-width:400px;margin:60px auto;padding:20px;background:#111;color:#fff">
  <h2>Connect Garmin MCP</h2>
  <p style="color:#aaa;font-size:14px">Enter your <code>MCP_BEARER_TOKEN</code> to authorize Gemini.</p>
  <form method="POST" action="/oauth/authorize">
    <input type="hidden" name="redirect_uri" value="${String(redirect_uri || "")}" />
    <input type="hidden" name="state" value="${String(state || "")}" />
    <input type="hidden" name="code_challenge" value="${String(code_challenge || "")}" />
    <input type="hidden" name="code_challenge_method" value="${String(code_challenge_method || "")}" />
    <input type="password" name="token" placeholder="MCP Bearer Token" required
      style="width:100%;padding:10px;margin:12px 0;border-radius:6px;border:1px solid #444;background:#222;color:#fff;box-sizing:border-box" />
    <button type="submit"
      style="width:100%;padding:10px;border-radius:6px;border:none;background:#3b82f6;color:#fff;font-weight:600;cursor:pointer">
      Approve Connection
    </button>
  </form>
</body>
</html>`);
  }

  if (req.method === "POST") {
    const { token, redirect_uri, state, code_challenge, code_challenge_method } =
      req.body || {};
    const expected = process.env.MCP_BEARER_TOKEN || "";

    if (
      !token ||
      token.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected))
    ) {
      return res.status(401).send("Invalid MCP_BEARER_TOKEN. Go back and try again.");
    }

    const code = createAuthCode({
      redirect_uri,
      code_challenge,
      code_challenge_method,
    });

    const target = new URL(redirect_uri);
    target.searchParams.set("code", code);
    if (state) target.searchParams.set("state", state);

    return res.redirect(302, target.toString());
  }

  return res.status(405).end();
}
