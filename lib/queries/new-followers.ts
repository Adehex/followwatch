import { prisma } from "@/lib/db/prisma";

export interface NewFollowerRow {
  id: string;
  username: string;
  displayName: string;
  profileImageUrl: string | null;
  followedAt: Date;
}

export async function getNewFollowers(userId: string, limit = 50): Promise<NewFollowerRow[]> {
  const events = await prisma.followerEvent.findMany({
    where: { userId, type: "FOLLOW" },
    orderBy: { detectedAt: "desc" },
    take: limit,
    include: { follower: true },
  });

  return events.map(
    (e: {
      id: string;
      lastSeenAt: Date;
      follower: { username: string; displayName: string; profileImageUrl: string | null };
    }) => ({
      id: e.id,
      username: e.follower.username,
      displayName: e.follower.displayName,
      profileImageUrl: e.follower.profileImageUrl,
      followedAt: e.lastSeenAt,
    })
  );
}
