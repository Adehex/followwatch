import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getRelationships, RelationshipCategory } from "@/lib/queries/relationships";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { FollowerCard } from "@/components/followers/follower-card";
import { RelationshipTabs } from "@/components/followers/relationship-tabs";

const VALID_CATEGORIES: RelationshipCategory[] = ["mutual", "you_follow", "they_follow"];

const EMPTY_COPY: Record<RelationshipCategory, string> = {
  mutual: "No mutual follows found yet.",
  you_follow: "Everyone you follow currently follows you back.",
  they_follow: "Everyone who follows you is followed back.",
};

export default async function RelationshipsPage({
  searchParams,
}: {
  searchParams: { tab?: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  const category = VALID_CATEGORIES.includes(searchParams.tab as RelationshipCategory)
    ? (searchParams.tab as RelationshipCategory)
    : "mutual";

  const rows = await getRelationships(user.id, category);

  return (
    <DashboardShell activePath="/relationships" username={user.username} lastSyncAt={user.lastSyncAt}>
      <h1 className="font-display text-2xl font-semibold">Relationships</h1>
      <p className="mt-1 text-muted-foreground">See how your following and follower lists overlap.</p>

      <div className="mt-6">
        <RelationshipTabs active={category} />
      </div>

      <div className="mt-6 flex flex-col gap-3">
        {rows.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
            {EMPTY_COPY[category]}
          </p>
        ) : (
          rows.map((row) => (
            <FollowerCard
              key={row.id}
              username={row.username}
              displayName={row.displayName}
              profileImageUrl={row.profileImageUrl}
            />
          ))
        )}
      </div>
    </DashboardShell>
  );
}
