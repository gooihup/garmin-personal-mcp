import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getMetadata } from "../src/oauth.js";

export default function handler(req: VercelRequest, res: VercelResponse) {
  const proto = (req.headers["x-forwarded-proto"] as string) || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const baseUrl = `${proto}://${host}`;

  res.setHeader("Access-Control-Allow-Origin", "*");
  res.status(200).json({
    ...getMetadata(baseUrl),
    resource: `${baseUrl}/mcp`,
    authorization_servers: [baseUrl],
  });
}
