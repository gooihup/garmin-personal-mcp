import crypto from "node:crypto";

function getSecret(): string {
  const secret = process.env.MCP_BEARER_TOKEN;
  if (!secret) throw new Error("MCP_BEARER_TOKEN is not configured");
  return secret;
}

function signPayload(payload: object): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifySignedToken(
  token: string,
  expectedType: "code" | "access"
): Record<string, any> | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(data)
    .digest("base64url");

  if (
    sig.length !== expectedSig.length ||
    !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (parsed.type !== expectedType) return null;
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function isAuthorizedBearer(authHeader: string | undefined): boolean {
  if (!authHeader?.startsWith("Bearer ")) return false;
  const token = authHeader.slice(7).trim();
  const secret = getSecret();

  // 1. Accept raw MCP_BEARER_TOKEN (keeps Gemini CLI / Claude working)
  if (
    token.length === secret.length &&
    crypto.timingSafeEqual(Buffer.from(token), Buffer.from(secret))
  ) {
    return true;
  }

  // 2. Accept OAuth access token issued to Gemini Web
  return verifySignedToken(token, "access") !== null;
}

export function getMetadata(baseUrl: string) {
  return {
    issuer: baseUrl,
    authorization_endpoint: `${baseUrl}/oauth/authorize`,
    token_endpoint: `${baseUrl}/oauth/token`,
    registration_endpoint: `${baseUrl}/oauth/register`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code"],
    token_endpoint_auth_methods_supported: ["none", "client_secret_post"],
    code_challenge_methods_supported: ["S256", "plain"],
  };
}

export function createAuthCode(params: {
  redirect_uri: string;
  code_challenge?: string;
  code_challenge_method?: string;
}): string {
  return signPayload({
    type: "code",
    ...params,
    exp: Date.now() + 5 * 60 * 1000, // 5 minutes
  });
}

export function createAccessToken(): string {
  return signPayload({
    type: "access",
    exp: Date.now() + 90 * 24 * 60 * 60 * 1000, // 90 days
  });
}

export function verifyPkce(
  codeVerifier: string | undefined,
  codeChallenge: string | undefined,
  method: string | undefined
): boolean {
  if (!codeChallenge) return true;
  if (!codeVerifier) return false;
  if (method === "S256") {
    const hash = crypto
      .createHash("sha256")
      .update(codeVerifier)
      .digest("base64url");
    return hash === codeChallenge;
  }
  return codeVerifier === codeChallenge;
}
