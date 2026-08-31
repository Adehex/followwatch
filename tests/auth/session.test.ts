import { describe, it, expect } from "vitest";
import { SignJWT } from "jose";
import { createSessionToken, verifySessionToken } from "@/lib/auth/session";

/**
 * These cover the "Authentication" cases from the spec at the session-token
 * layer (the part of the OAuth flow this codebase can unit test without a
 * live network call to X or a running Next.js server):
 *   - OAuth success  -> a session token issued for a real user verifies and
 *                       resolves back to that user's id.
 *   - OAuth failure  -> a malformed/tampered token never verifies, mirroring
 *                       what happens if the callback route is handed a bad
 *                       state/code and refuses to issue a session at all.
 *   - Expired session -> a token past its expiration is rejected even
 *                        though it's otherwise well-formed and correctly signed.
 */

describe("session tokens", () => {
  it("verifies a freshly issued token back to the original user id (OAuth success)", async () => {
    const token = await createSessionToken("user_123");
    const userId = await verifySessionToken(token);
    expect(userId).toEqual("user_123");
  });

  it("rejects a tampered token (OAuth failure)", async () => {
    const token = await createSessionToken("user_123");
    const tampered = token.slice(0, -2) + (token.endsWith("a") ? "b" : "a");
    const userId = await verifySessionToken(tampered);
    expect(userId).toBeNull();
  });

  it("rejects garbage input rather than throwing", async () => {
    const userId = await verifySessionToken("not-a-real-jwt");
    expect(userId).toBeNull();
  });

  it("rejects an expired session token", async () => {
    const secret = new TextEncoder().encode(process.env.SESSION_SECRET);
    const expiredToken = await new SignJWT({ sub: "user_123" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt(Math.floor(Date.now() / 1000) - 120)
      .setExpirationTime(Math.floor(Date.now() / 1000) - 60) // expired 1 minute ago
      .sign(secret);

    const userId = await verifySessionToken(expiredToken);
    expect(userId).toBeNull();
  });
});
