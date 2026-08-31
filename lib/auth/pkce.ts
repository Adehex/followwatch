import { randomBytes, createHash } from "crypto";

/**
 * OAuth 2.0 PKCE (RFC 7636) helpers. X's OAuth 2.0 implementation requires
 * PKCE, which also protects against authorization-code interception —
 * worth using correctly even though this is a confidential client.
 */

function base64UrlEncode(input: Buffer): string {
  return input
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function generateState(): string {
  return base64UrlEncode(randomBytes(24));
}

export function generateCodeVerifier(): string {
  return base64UrlEncode(randomBytes(32));
}

export function deriveCodeChallenge(verifier: string): string {
  return base64UrlEncode(createHash("sha256").update(verifier).digest());
}
