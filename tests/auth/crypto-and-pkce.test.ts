import { describe, it, expect } from "vitest";
import { generateState, generateCodeVerifier, deriveCodeChallenge } from "@/lib/auth/pkce";
import { encryptToken, decryptToken } from "@/lib/auth/crypto";

describe("PKCE helpers", () => {
  it("generates unique, url-safe state values", () => {
    const a = generateState();
    const b = generateState();
    expect(a).not.toEqual(b);
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("derives a deterministic challenge from a verifier", () => {
    const verifier = generateCodeVerifier();
    const challengeOne = deriveCodeChallenge(verifier);
    const challengeTwo = deriveCodeChallenge(verifier);
    expect(challengeOne).toEqual(challengeTwo);
    expect(challengeOne).not.toEqual(verifier);
  });

  it("produces different challenges for different verifiers", () => {
    const challengeA = deriveCodeChallenge(generateCodeVerifier());
    const challengeB = deriveCodeChallenge(generateCodeVerifier());
    expect(challengeA).not.toEqual(challengeB);
  });
});

describe("token encryption", () => {
  it("round-trips a token through encrypt/decrypt", () => {
    const original = "mock-x-access-token-value";
    const encrypted = encryptToken(original);
    expect(encrypted).not.toEqual(original);
    expect(decryptToken(encrypted)).toEqual(original);
  });

  it("produces different ciphertext for the same input each time (random IV)", () => {
    const encryptedOnce = encryptToken("same-input");
    const encryptedTwice = encryptToken("same-input");
    expect(encryptedOnce).not.toEqual(encryptedTwice);
  });

  it("fails to decrypt if the ciphertext has been tampered with", () => {
    const encrypted = encryptToken("sensitive-value");
    const tampered = encrypted.slice(0, -4) + "abcd";
    expect(() => decryptToken(tampered)).toThrow();
  });
});
