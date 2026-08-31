import { PrismaClient } from "@prisma/client";

// Standard Next.js singleton pattern: avoids exhausting Postgres connections
// from hot-reloading a new PrismaClient on every dev-server file change.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient(): PrismaClient {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

/**
 * Lazily instantiated via a Proxy: the real PrismaClient (which requires
 * `prisma generate` to have run, and eventually a live DATABASE_URL) is only
 * constructed the first time a property on `prisma` is actually accessed —
 * not just because some module imported this file. That keeps modules like
 * lib/auth/session.ts importable (e.g. in unit tests that only exercise the
 * pure token-signing helpers) without requiring a database to exist.
 */
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    if (!globalForPrisma.prisma) {
      globalForPrisma.prisma = createClient();
    }
    return Reflect.get(globalForPrisma.prisma as object, prop, receiver);
  },
});
