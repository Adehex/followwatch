import { prisma } from "@/lib/db/prisma";

/**
 * Every query in this file takes `userId` from the caller (which always
 * comes from the verified session, never from a URL param) and filters by
 * it directly in the Prisma `where` clause. That's what makes it structurally
 * impossible for user A to read user B's data by editing an id in the URL —
 * there's no code path that fetches a resource by its own id without also
 * constraining by userId.
 */

export type ChartPeriod = "7d" | "30d" | "90d" | "1y" | "all";

function periodToSince(period: ChartPeriod): Date | null {
  const now = Date.now();
  switch (period) {
    case "7d":
      return new Date(now - 7 * 24 * 60 * 60 * 1000);
    case "30d":
      return new Date(now - 30 * 24 * 60 * 60 * 1000);
    case "90d":
      return new Date(now - 90 * 24 * 60 * 60 * 1000);
    case "1y":
      return new Date(now - 365 * 24 * 60 * 60 * 1000);
    case "all":
      return null;
  }
}

export async function getDashboardStats(userId: string, period: ChartPeriod = "30d") {
  const since = periodToSince(period);

  const [currentFollowerCount, newFollowers, unfollowers] = await Promise.all([
    prisma.userFollower.count({ where: { userId, theyFollowYou: true } }),
    prisma.followerEvent.count({
      where: { userId, type: "FOLLOW", ...(since ? { detectedAt: { gte: since } } : {}) },
    }),
    prisma.followerEvent.count({
      where: { userId, type: "UNFOLLOW", ...(since ? { detectedAt: { gte: since } } : {}) },
    }),
  ]);

  return {
    followerCount: currentFollowerCount,
    newFollowers,
    unfollowers,
    netGrowth: newFollowers - unfollowers,
  };
}

export interface GrowthPoint {
  date: string;
  followerCount: number;
}

export async function getFollowerGrowth(userId: string, period: ChartPeriod = "30d"): Promise<GrowthPoint[]> {
  const since = periodToSince(period);

  const snapshots = await prisma.followerSnapshot.findMany({
    where: { userId, ...(since ? { capturedAt: { gte: since } } : {}) },
    orderBy: { capturedAt: "asc" },
    select: { capturedAt: true, followerCount: true },
  });

  return snapshots.map((s: { capturedAt: Date; followerCount: number }) => ({
    date: s.capturedAt.toISOString(),
    followerCount: s.followerCount,
  }));
}

export interface ActivityItem {
  id: string;
  type: "FOLLOW" | "UNFOLLOW";
  username: string;
  displayName: string;
  profileImageUrl: string | null;
  detectedAt: Date;
}

export async function getRecentActivity(userId: string, limit = 20): Promise<ActivityItem[]> {
  const events = await prisma.followerEvent.findMany({
    where: { userId },
    orderBy: { detectedAt: "desc" },
    take: limit,
    include: { follower: true },
  });

  return events.map(
    (e: {
      id: string;
      type: "FOLLOW" | "UNFOLLOW";
      detectedAt: Date;
      follower: { username: string; displayName: string; profileImageUrl: string | null };
    }) => ({
      id: e.id,
      type: e.type,
      username: e.follower.username,
      displayName: e.follower.displayName,
      profileImageUrl: e.follower.profileImageUrl,
      detectedAt: e.detectedAt,
    })
  );
}
