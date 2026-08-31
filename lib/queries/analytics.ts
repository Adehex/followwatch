import { prisma } from "@/lib/db/prisma";
import { ChartPeriod } from "./dashboard";

export interface FollowsVsUnfollowsPoint {
  date: string;
  follows: number;
  unfollows: number;
}

/**
 * Buckets FollowerEvents by day for the "Follows vs Unfollows" chart.
 * Returns an empty array (never fabricated data) if there isn't enough
 * history yet — the analytics page is responsible for showing the
 * "still collecting your follower history" empty state in that case.
 */
export async function getFollowsVsUnfollows(
  userId: string,
  since: Date | null
): Promise<FollowsVsUnfollowsPoint[]> {
  const events = await prisma.followerEvent.findMany({
    where: { userId, ...(since ? { detectedAt: { gte: since } } : {}) },
    orderBy: { detectedAt: "asc" },
    select: { type: true, detectedAt: true },
  });

  const byDay = new Map<string, { follows: number; unfollows: number }>();
  for (const event of events) {
    const day = event.detectedAt.toISOString().slice(0, 10);
    const bucket = byDay.get(day) ?? { follows: 0, unfollows: 0 };
    if (event.type === "FOLLOW") bucket.follows += 1;
    else bucket.unfollows += 1;
    byDay.set(day, bucket);
  }

  return [...byDay.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([date, counts]) => ({ date, ...counts }));
}

export interface BestPeriod {
  date: string;
  netGrowth: number;
}

/** Finds the single day with the highest net growth, based only on stored events. */
export function findBestGrowthPeriod(points: FollowsVsUnfollowsPoint[]): BestPeriod | null {
  if (points.length === 0) return null;
  let best = points[0]!;
  let bestNet = best.follows - best.unfollows;
  for (const point of points.slice(1)) {
    const net = point.follows - point.unfollows;
    if (net > bestNet) {
      best = point;
      bestNet = net;
    }
  }
  return { date: best.date, netGrowth: bestNet };
}

export function findMostActivePeriod(points: FollowsVsUnfollowsPoint[]): BestPeriod | null {
  if (points.length === 0) return null;
  let best = points[0]!;
  for (const point of points.slice(1)) {
    if (point.follows > best.follows) best = point;
  }
  return { date: best.date, netGrowth: best.follows };
}
