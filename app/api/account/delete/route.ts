import { NextResponse } from "next/server";
import { getCurrentUserId, SESSION_COOKIE } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

// Permanently deletes everything FollowWatch stored for this user:
// snapshots, relationship rows, events, and the user record itself
// (which cascades via onDelete: Cascade in schema.prisma). Followers
// shared with other FollowWatch users are left in place since they aren't
// this user's data to delete.
export async function POST() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  await prisma.user.delete({ where: { id: userId } });

  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
