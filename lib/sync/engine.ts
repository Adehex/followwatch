import { prisma } from "@/lib/db/prisma";
import { getXProvider } from "@/lib/x/client";
import { decryptToken, encryptToken } from "@/lib/auth/crypto";
import { XProviderError, XFollowerProfile } from "@/lib/x/types";
import { compareSnapshots } from "./compare";

const MAX_PAGES_PER_SYNC = 50; // safety cap: 50 pages * 1000 = 50k followers per sync run
const DEFAULT_SYNC_INTERVAL_HOURS = Number(process.env.SYNC_INTERVAL_HOURS ?? 6);

export interface SyncResult {
  status: "baseline" | "synced" | "no_change";
  followerCount: number;
  newFollowerCount: number;
  unfollowerCount: number;
  nextSyncAt: Date;
}

/**
 * Runs one full sync for a user: fetch current followers from X, diff
 * against the previous snapshot, and persist the result. Safe to call
 * repeatedly — see the idempotency notes inline and
 * tests/sync/idempotency.test.ts.
 */
export async function runSyncForUser(userId: string): Promise<SyncResult> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });

  if (user.syncStatus === "SYNCING") {
    throw new Error("Sync already in progress for this user");
  }

  await prisma.user.update({ where: { id: userId }, data: { syncStatus: "SYNCING" } });

  try {
    const provider = getXProvider();
    const accessToken = await ensureFreshAccessToken(userId);

    // 1. Page through every follower currently reported by X.
    const currentFollowers: XFollowerProfile[] = [];
    let paginationToken: string | null = null;
    let pages = 0;
    do {
      const page = await provider.getFollowersPage({
        accessToken,
        xUserId: user.xUserId,
        paginationToken,
      });
      currentFollowers.push(...page.followers);
      paginationToken = page.nextToken;
      pages += 1;
    } while (paginationToken && pages < MAX_PAGES_PER_SYNC);

    // 2. Upsert every follower's profile data (names/avatars can change).
    for (const follower of currentFollowers) {
      await prisma.follower.upsert({
        where: { xUserId: follower.xUserId },
        create: {
          xUserId: follower.xUserId,
          username: follower.username,
          displayName: follower.displayName,
          profileImageUrl: follower.profileImageUrl,
        },
        update: {
          username: follower.username,
          displayName: follower.displayName,
          profileImageUrl: follower.profileImageUrl,
        },
      });
    }

    const currentIds = new Set(currentFollowers.map((f) => f.xUserId));

    // 3. Find the previous snapshot (if any) before writing a new one.
    const previousSnapshot = await prisma.followerSnapshot.findFirst({
      where: { userId },
      orderBy: { capturedAt: "desc" },
      include: { members: { include: { follower: true } } },
    });

    const nextSyncAt = new Date(Date.now() + DEFAULT_SYNC_INTERVAL_HOURS * 60 * 60 * 1000);

    if (!previousSnapshot) {
      // First-ever sync: establish a baseline only. We genuinely don't know
      // who followed before today, so we don't manufacture FOLLOW events
      // for the whole existing audience (spec section 31).
      await createSnapshot(userId, currentFollowers);
      await syncRelationshipTable(userId, currentIds);
      await prisma.user.update({
        where: { id: userId },
        data: { lastSyncAt: new Date(), nextSyncAt, syncStatus: "IDLE" },
      });
      return {
        status: "baseline",
        followerCount: currentFollowers.length,
        newFollowerCount: 0,
        unfollowerCount: 0,
        nextSyncAt,
      };
    }

    const previousIds: string[] = (
      previousSnapshot.members as { follower: { xUserId: string } }[]
    ).map((m) => m.follower.xUserId);

    // Optimization: if nothing changed, don't write a redundant snapshot —
    // this also keeps repeated syncs of an unchanged list cheap and clean.
    const previousIdSet = new Set(previousIds);
    const unchanged =
      previousIdSet.size === currentIds.size &&
      [...previousIdSet].every((id) => currentIds.has(id));

    if (unchanged) {
      await prisma.user.update({
        where: { id: userId },
        data: { lastSyncAt: new Date(), nextSyncAt, syncStatus: "IDLE" },
      });
      return {
        status: "no_change",
        followerCount: currentFollowers.length,
        newFollowerCount: 0,
        unfollowerCount: 0,
        nextSyncAt,
      };
    }

    const newSnapshot = await createSnapshot(userId, currentFollowers);
    const diff = compareSnapshots(previousIds, [...currentIds]);

    const followerRows = (await prisma.follower.findMany({
      where: { xUserId: { in: [...diff.newFollowerIds, ...diff.unfollowerIds] } },
    })) as { id: string; xUserId: string }[];
    const followerIdByXId = new Map(followerRows.map((f) => [f.xUserId, f.id]));

    // 4. Record events. The unique constraint on FollowerEvent
    // (userId, followerId, type, lastSeenAt) makes this safe to retry: a
    // repeated insert of the exact same transition is skipped, not duplicated.
    const eventRows = [
      ...diff.newFollowerIds.map((xId) => ({
        userId,
        followerId: followerIdByXId.get(xId)!,
        type: "FOLLOW" as const,
        firstSeenAt: previousSnapshot.capturedAt,
        lastSeenAt: newSnapshot.capturedAt,
      })),
      ...diff.unfollowerIds.map((xId) => ({
        userId,
        followerId: followerIdByXId.get(xId)!,
        type: "UNFOLLOW" as const,
        firstSeenAt: previousSnapshot.capturedAt,
        lastSeenAt: newSnapshot.capturedAt,
      })),
    ].filter((row) => row.followerId);

    if (eventRows.length > 0) {
      await prisma.followerEvent.createMany({ data: eventRows, skipDuplicates: true });
    }

    await syncRelationshipTable(userId, currentIds);

    await prisma.user.update({
      where: { id: userId },
      data: { lastSyncAt: new Date(), nextSyncAt, syncStatus: "IDLE" },
    });

    return {
      status: "synced",
      followerCount: currentFollowers.length,
      newFollowerCount: diff.newFollowerIds.length,
      unfollowerCount: diff.unfollowerIds.length,
      nextSyncAt,
    };
  } catch (error) {
    // Back off rather than retrying immediately in a loop (spec section 25).
    const backoffMs =
      error instanceof XProviderError && error.retryAfterSeconds
        ? error.retryAfterSeconds * 1000
        : 30 * 60 * 1000;

    await prisma.user.update({
      where: { id: userId },
      data: {
        syncStatus: "ERROR",
        nextSyncAt: new Date(Date.now() + backoffMs),
      },
    });
    throw error;
  }
}

async function createSnapshot(userId: string, followers: XFollowerProfile[]) {
  const followerRows = (await prisma.follower.findMany({
    where: { xUserId: { in: followers.map((f) => f.xUserId) } },
  })) as { id: string }[];

  return prisma.followerSnapshot.create({
    data: {
      userId,
      followerCount: followers.length,
      members: {
        create: followerRows.map((f) => ({ followerId: f.id })),
      },
    },
  });
}

/** Keeps the UserFollower "current relationship" table in sync for the /relationships page. */
async function syncRelationshipTable(userId: string, currentFollowerXIds: Set<string>) {
  const followerRows = (await prisma.follower.findMany({
    where: { xUserId: { in: [...currentFollowerXIds] } },
  })) as { id: string }[];

  for (const follower of followerRows) {
    await prisma.userFollower.upsert({
      where: { userId_followerId: { userId, followerId: follower.id } },
      create: { userId, followerId: follower.id, theyFollowYou: true, lastSeenAt: new Date() },
      update: { theyFollowYou: true, lastSeenAt: new Date() },
    });
  }

  // Anyone not in the current set anymore no longer follows the user.
  await prisma.userFollower.updateMany({
    where: { userId, followerId: { notIn: followerRows.map((f) => f.id) } },
    data: { theyFollowYou: false },
  });
}

async function ensureFreshAccessToken(userId: string): Promise<string> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const isExpired = user.tokenExpiresAt ? user.tokenExpiresAt.getTime() < Date.now() + 60_000 : false;

  if (!isExpired) {
    return decryptToken(user.accessTokenEncrypted);
  }

  if (!user.refreshTokenEncrypted) {
    throw new XProviderError("AUTH_FAILED", "Access token expired and no refresh token is stored");
  }

  const provider = getXProvider();
  const refreshed = await provider.refreshTokens(decryptToken(user.refreshTokenEncrypted));

  await prisma.user.update({
    where: { id: userId },
    data: {
      accessTokenEncrypted: encryptToken(refreshed.accessToken),
      refreshTokenEncrypted: refreshed.refreshToken ? encryptToken(refreshed.refreshToken) : null,
      tokenExpiresAt: refreshed.expiresAt,
    },
  });

  return refreshed.accessToken;
}
