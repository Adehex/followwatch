import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getUnfollowers } from "@/lib/queries/unfollowers";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { FollowerCard } from "@/components/followers/follower-card";
import { SearchAndSort } from "@/components/followers/search-and-sort";

export default async function UnfollowersPage({
  searchParams,
}: {
  searchParams: { q?: string; sort?: "newest" | "oldest" };
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  const unfollowers = await getUnfollowers(user.id, {
    search: searchParams.q,
    sort: searchParams.sort,
  });

  return (
    <DashboardShell activePath="/unfollowers" username={user.username} lastSyncAt={user.lastSyncAt}>
      <h1 className="font-display text-2xl font-semibold">People Who Unfollowed You</h1>
      <p className="mt-1 text-muted-foreground">
        Based on changes detected between your synced follower snapshots.
      </p>

      <div className="mt-6">
        <SearchAndSort defaultQuery={searchParams.q} defaultSort={searchParams.sort} />
      </div>

      <div className="mt-6 flex flex-col gap-3">
        {unfollowers.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
            Great news! We haven&apos;t detected anyone unfollowing you yet.
          </p>
        ) : (
          unfollowers.map((row) => (
            <FollowerCard
              key={row.id}
              username={row.username}
              displayName={row.displayName}
              profileImageUrl={row.profileImageUrl}
              status="unfollowed"
              windowStart={row.windowStart}
              windowEnd={row.windowEnd}
            />
          ))
        )}
      </div>
    </DashboardShell>
  );
}
