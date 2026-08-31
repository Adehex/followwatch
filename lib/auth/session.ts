import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db/prisma";

/**
 * Sessions are a signed, HTTP-only, SameSite=Lax cookie containing only the
 * internal FollowWatch user id (never the X access token — that stays
 * server-side and encrypted in Postgres, per section 16 of the spec).
 */

export const SESSION_COOKIE = "followwatch_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("Missing required environment variable: SESSION_SECRET");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(userId: string): Promise<string> {
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

/** For use in Server Components / Route Handlers reading the incoming request's cookies. */
export async function getCurrentUserId(): Promise<string | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

/**
 * Loads the full current user or returns null. Callers (pages, API routes)
 * are responsible for redirecting/responding 401 when this is null — see
 * middleware.ts for the blanket route-protection layer.
 */
export async function getCurrentUser() {
  const userId = await getCurrentUserId();
  if (!userId) return null;
  return prisma.user.findUnique({ where: { id: userId } });
}

/**
 * Every user-owned-resource lookup in this app should filter by userId
 * (e.g. `prisma.followerEvent.findMany({ where: { userId } })`) rather than
 * fetching by resource id alone and checking ownership after the fact —
 * that pattern is what makes "change the ID in the URL" attacks impossible
 * by construction (spec section 23).
 */
export async function requireUserId(): Promise<string> {
  const userId = await getCurrentUserId();
  if (!userId) {
    throw new Error("UNAUTHENTICATED");
  }
  return userId;
}
