import { NextResponse } from "next/server";
import { getCurrentUserId, SESSION_COOKIE } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

// Disconnects X without deleting historical data — the user can reconnect
// later and pick up where they left off. Compare with /api/account/delete,
// which is the destructive "forget everything" option.
export async function POST() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      accessTokenEncrypted: "",
      refreshTokenEncrypted: null,
      tokenExpiresAt: null,
      nextSyncAt: null,
      syncStatus: "IDLE",
    },
  });

  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
