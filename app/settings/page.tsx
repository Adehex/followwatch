import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { SyncNowButton } from "@/components/dashboard/sync-now-button";
import { DangerZone } from "@/components/settings/danger-zone";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  return (
    <DashboardShell activePath="/settings" username={user.username} lastSyncAt={user.lastSyncAt}>
      <h1 className="font-display text-2xl font-semibold">Settings</h1>

      <div className="mt-6 flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
            <CardDescription>Your connected X account.</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-sm font-medium">
              {user.displayName.charAt(0)}
            </div>
            <div>
              <p className="font-medium">{user.displayName}</p>
              <p className="text-sm text-muted-foreground">@{user.username}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Synchronization</CardTitle>
            <CardDescription>How often we check for follower changes.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-1 text-sm">
              <p>
                <span className="text-muted-foreground">Last sync: </span>
                {user.lastSyncAt ? user.lastSyncAt.toLocaleString() : "Never"}
              </p>
              <p>
                <span className="text-muted-foreground">Next scheduled sync: </span>
                {user.nextSyncAt ? user.nextSyncAt.toLocaleString() : "Not scheduled"}
              </p>
            </div>
            <div className="mt-4">
              <SyncNowButton lastSyncAt={user.lastSyncAt} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Privacy</CardTitle>
            <CardDescription>What FollowWatch stores about you.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
              <li>Your X profile (username, display name, avatar) and encrypted OAuth tokens.</li>
              <li>Periodic snapshots of your follower list, used only to detect changes over time.</li>
              <li>A history of follow/unfollow events derived from those snapshots.</li>
              <li>We never store your X password — authentication happens entirely through X&apos;s own OAuth screen.</li>
            </ul>
          </CardContent>
        </Card>

        <DangerZone />
      </div>
    </DashboardShell>
  );
}
