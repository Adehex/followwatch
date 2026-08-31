import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "crypto";

/**
 * Encrypts OAuth access/refresh tokens before they're written to Postgres,
 * so a database dump or read-replica leak alone doesn't hand out live X
 * credentials. Uses AES-256-GCM (authenticated encryption).
 *
 * Key management note: TOKEN_ENCRYPTION_KEY should be a long random secret
 * (see .env.example) managed the same way you'd manage any other production
 * secret — e.g. your host's encrypted environment variables or a secrets
 * manager. Rotating it will make previously-stored tokens undecryptable, so
 * plan a re-auth flow if you ever rotate it.
 */

function getKey(): Buffer {
  const secret = process.env.TOKEN_ENCRYPTION_KEY;
  if (!secret) {
    throw new Error("Missing required environment variable: TOKEN_ENCRYPTION_KEY");
  }
  // Derive a fixed-length 256-bit key regardless of the raw secret's length.
  return scryptSync(secret, "followwatch-token-encryption", 32);
}

const IV_LENGTH = 12; // recommended IV length for GCM

export function encryptToken(plainText: string): string {
  const key = getKey();
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  // Store iv + authTag + ciphertext together, base64-encoded, as one column.
  return Buffer.concat([iv, authTag, encrypted]).toString("base64");
}

export function decryptToken(stored: string): string {
  const key = getKey();
  const buffer = Buffer.from(stored, "base64");
  const iv = buffer.subarray(0, IV_LENGTH);
  const authTag = buffer.subarray(IV_LENGTH, IV_LENGTH + 16);
  const encrypted = buffer.subarray(IV_LENGTH + 16);

  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString("utf8");
}
