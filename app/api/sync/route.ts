import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/auth/session";
import { runSyncForUser } from "@/lib/sync/engine";
import { logServerError, toUserMessage } from "@/lib/x/errors";
import { checkRateLimit } from "@/lib/rate-limit";

// POST /api/sync — triggers "Sync Now". Auth-protected: only ever acts on
// the signed-in user's own data (no user id is ever read from the request).
export async function POST() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  // Prevent a user (or a stuck client retry loop) from hammering the sync
  // endpoint and burning through X API rate limits.
  const { allowed, retryAfterSeconds } = checkRateLimit(`sync:${userId}`, {
    limit: 1,
    windowMs: 60_000,
  });
  if (!allowed) {
    return NextResponse.json(
      { error: "Please wait a moment before syncing again.", retryAfterSeconds },
      { status: 429 }
    );
  }

  try {
    const result = await runSyncForUser(userId);
    return NextResponse.json(result);
  } catch (error) {
    logServerError("manual sync", error);
    return NextResponse.json({ error: toUserMessage(error) }, { status: 502 });
  }
}
