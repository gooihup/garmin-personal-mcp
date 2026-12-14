import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  createAccessToken,
  verifyPkce,
  verifySignedToken,
} from "../src/oauth.js";

export default function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).end();

  const { code, redirect_uri, code_verifier } = req.body || {};
  const payload = verifySignedToken(String(code || ""), "code");

  if (!payload) {
    return res.status(400).json({ error: "invalid_grant" });
  }
  if (payload.redirect_uri && payload.redirect_uri !== redirect_uri) {
    return res.status(400).json({ error: "invalid_grant" });
  }
  if (
    !verifyPkce(
      code_verifier,
      payload.code_challenge,
      payload.code_challenge_method
    )
  ) {
    return res.status(400).json({ error: "invalid_grant" });
  }

  return res.status(200).json({
    access_token: createAccessToken(),
    token_type: "Bearer",
    expires_in: 90 * 24 * 60 * 60,
  });
}
