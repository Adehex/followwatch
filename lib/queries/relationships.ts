import { prisma } from "@/lib/db/prisma";

export type RelationshipCategory = "mutual" | "you_follow" | "they_follow";

export interface RelationshipRow {
  id: string;
  username: string;
  displayName: string;
  profileImageUrl: string | null;
}

export async function getRelationships(
  userId: string,
  category: RelationshipCategory
): Promise<RelationshipRow[]> {
  const where =
    category === "mutual"
      ? { userId, theyFollowYou: true, youFollowThem: true }
      : category === "you_follow"
        ? { userId, youFollowThem: true, theyFollowYou: false }
        : { userId, theyFollowYou: true, youFollowThem: false };

  const rows = await prisma.userFollower.findMany({
    where,
    include: { follower: true },
    orderBy: { lastSeenAt: "desc" },
  });

  return rows.map(
    (r: {
      follower: { id: string; username: string; displayName: string; profileImageUrl: string | null };
    }) => ({
      id: r.follower.id,
      username: r.follower.username,
      displayName: r.follower.displayName,
      profileImageUrl: r.follower.profileImageUrl,
    })
  );
}
