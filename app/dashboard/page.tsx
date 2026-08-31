import { redirect } from "next/navigation";
import { Users, UserPlus, UserMinus, TrendingUp } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { getDashboardStats, getFollowerGrowth, getRecentActivity, ChartPeriod } from "@/lib/queries/dashboard";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { StatCard } from "@/components/dashboard/stat-card";
import { FollowerGrowthChart } from "@/components/charts/follower-growth-chart";
import { ActivityTimeline } from "@/components/dashboard/activity-timeline";

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: { period?: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  const period = (searchParams.period as ChartPeriod) ?? "30d";
  const [stats, growth, activity] = await Promise.all([
    getDashboardStats(user.id, period),
    getFollowerGrowth(user.id, period),
    getRecentActivity(user.id),
  ]);

  return (
    <DashboardShell activePath="/dashboard" username={user.username} lastSyncAt={user.lastSyncAt}>
      <h1 className="font-display text-2xl font-semibold">
        {greeting()}, @{user.username}
      </h1>
      <p className="mt-1 text-muted-foreground">Your follower activity at a glance.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Followers" value={stats.followerCount.toLocaleString()} icon={Users} />
        <StatCard label="New Followers" value={stats.newFollowers} icon={UserPlus} tone="success" />
        <StatCard label="Unfollowers" value={stats.unfollowers} icon={UserMinus} tone="danger" />
        <StatCard
          label="Net Growth"
          value={stats.netGrowth >= 0 ? `+${stats.netGrowth}` : stats.netGrowth}
          icon={TrendingUp}
          tone={stats.netGrowth >= 0 ? "success" : "danger"}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <FollowerGrowthChart data={growth} activePeriod={period} />
        </div>
        <ActivityTimeline items={activity} />
      </div>
    </DashboardShell>
  );
}
