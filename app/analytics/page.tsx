import { redirect } from "next/navigation";
import { Award, Flame } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { getFollowerGrowth } from "@/lib/queries/dashboard";
import {
  getFollowsVsUnfollows,
  findBestGrowthPeriod,
  findMostActivePeriod,
} from "@/lib/queries/analytics";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { FollowerGrowthChart } from "@/components/charts/follower-growth-chart";
import { FollowsVsUnfollowsChart } from "@/components/charts/follows-vs-unfollows-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function formatDay(date: string): string {
  return new Date(date).toLocaleDateString(undefined, { month: "long", day: "numeric" });
}

export default async function AnalyticsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  const [growth, followsVsUnfollows] = await Promise.all([
    getFollowerGrowth(user.id, "all"),
    getFollowsVsUnfollows(user.id, null),
  ]);

  const bestGrowthPeriod = findBestGrowthPeriod(followsVsUnfollows);
  const mostActivePeriod = findMostActivePeriod(followsVsUnfollows);
  const netGrowth = followsVsUnfollows.reduce((sum, p) => sum + (p.follows - p.unfollows), 0);

  return (
    <DashboardShell activePath="/analytics" username={user.username} lastSyncAt={user.lastSyncAt}>
      <h1 className="font-display text-2xl font-semibold">Analytics</h1>
      <p className="mt-1 text-muted-foreground">
        Calculated only from the follower history we&apos;ve actually collected.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <FollowerGrowthChart data={growth} activePeriod="all" />
        <FollowsVsUnfollowsChart data={followsVsUnfollows} />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Net Growth (all time)</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className={`font-display text-2xl font-semibold ${netGrowth >= 0 ? "text-success" : "text-danger"}`}>
              {netGrowth >= 0 ? `+${netGrowth}` : netGrowth}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-2 pb-2">
            <Award className="h-4 w-4 text-accent" />
            <CardTitle className="text-sm text-muted-foreground">Best Growth Day</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {bestGrowthPeriod ? (
              <>
                <p className="font-display text-lg font-semibold">{formatDay(bestGrowthPeriod.date)}</p>
                <p className="text-sm text-success">+{bestGrowthPeriod.netGrowth} net</p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Not enough history yet.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-2 pb-2">
            <Flame className="h-4 w-4 text-accent" />
            <CardTitle className="text-sm text-muted-foreground">Most Active Day</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {mostActivePeriod ? (
              <>
                <p className="font-display text-lg font-semibold">{formatDay(mostActivePeriod.date)}</p>
                <p className="text-sm text-muted-foreground">{mostActivePeriod.netGrowth} new followers</p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Not enough history yet.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
