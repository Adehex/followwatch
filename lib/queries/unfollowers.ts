import { prisma } from "@/lib/db/prisma";

export interface UnfollowerRow {
  id: string;
  username: string;
  displayName: string;
  profileImageUrl: string | null;
  windowStart: Date;
  windowEnd: Date;
  currentlyFollowsBack: boolean;
}

export async function getUnfollowers(
  userId: string,
  options: { search?: string; sort?: "newest" | "oldest" } = {}
): Promise<UnfollowerRow[]> {
  const events = await prisma.followerEvent.findMany({
    where: {
      userId,
      type: "UNFOLLOW",
      ...(options.search
        ? {
            follower: {
              OR: [
                { username: { contains: options.search, mode: "insensitive" } },
                { displayName: { contains: options.search, mode: "insensitive" } },
              ],
            },
          }
        : {}),
    },
    orderBy: { detectedAt: options.sort === "oldest" ? "asc" : "desc" },
    include: { follower: true },
  });

  type EventRow = {
    id: string;
    followerId: string;
    firstSeenAt: Date;
    lastSeenAt: Date;
    follower: { username: string; displayName: string; profileImageUrl: string | null };
  };
  const typedEvents = events as EventRow[];

  // If someone unfollowed and later re-followed, don't show them as a
  // current unfollower — check the live relationship table.
  const relationships = await prisma.userFollower.findMany({
    where: { userId, followerId: { in: typedEvents.map((e) => e.followerId) } },
  });
  const followsBackMap = new Map(
    (relationships as { followerId: string; theyFollowYou: boolean }[]).map((r) => [
      r.followerId,
      r.theyFollowYou,
    ])
  );

  return typedEvents
    .filter((e) => !followsBackMap.get(e.followerId))
    .map((e) => ({
      id: e.id,
      username: e.follower.username,
      displayName: e.follower.displayName,
      profileImageUrl: e.follower.profileImageUrl,
      windowStart: e.firstSeenAt,
      windowEnd: e.lastSeenAt,
      currentlyFollowsBack: false,
    }));
}
