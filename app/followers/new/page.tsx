import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getNewFollowers } from "@/lib/queries/new-followers";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { FollowerCard } from "@/components/followers/follower-card";

export default async function NewFollowersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  const newFollowers = await getNewFollowers(user.id);

  return (
    <DashboardShell activePath="/followers/new" username={user.username} lastSyncAt={user.lastSyncAt}>
      <h1 className="font-display text-2xl font-semibold">New Followers</h1>
      <p className="mt-1 text-muted-foreground">People who have followed you since your last syncs.</p>

      <div className="mt-6 flex flex-col gap-3">
        {newFollowers.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
            No new followers detected during this period.
          </p>
        ) : (
          newFollowers.map((row) => (
            <FollowerCard
              key={row.id}
              username={row.username}
              displayName={row.displayName}
              profileImageUrl={row.profileImageUrl}
              followedAt={row.followedAt}
            />
          ))
        )}
      </div>
    </DashboardShell>
  );
}
