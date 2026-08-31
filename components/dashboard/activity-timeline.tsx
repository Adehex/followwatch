import { UserPlus, UserMinus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ActivityItem } from "@/lib/queries/dashboard";

function groupLabel(date: Date): string {
  const now = new Date();
  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (isSameDay(date, now)) return "Today";
  if (isSameDay(date, yesterday)) return "Yesterday";
  return date.toLocaleDateString(undefined, { month: "long", day: "numeric" });
}

function relativeTime(date: Date): string {
  const diffMs = Date.now() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) return "Just now";
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? "" : "s"} ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
}

export function ActivityTimeline({ items }: { items: ActivityItem[] }) {
  const groups = new Map<string, ActivityItem[]>();
  for (const item of items) {
    const label = groupLabel(item.detectedAt);
    groups.set(label, [...(groups.get(label) ?? []), item]);
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle>Recent Activity</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {items.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No activity yet. Keep your account connected while we build your follower history.
          </p>
        ) : (
          <div className="flex flex-col gap-6">
            {[...groups.entries()].map(([label, groupItems]) => (
              <div key={label}>
                <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {label}
                </p>
                <div className="flex flex-col gap-3">
                  {groupItems.map((item) => (
                    <div key={item.id} className="flex items-center gap-3">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                          item.type === "FOLLOW" ? "bg-success/10 text-success" : "bg-danger/10 text-danger"
                        }`}
                      >
                        {item.type === "FOLLOW" ? (
                          <UserPlus className="h-4 w-4" />
                        ) : (
                          <UserMinus className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">@{item.username}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.type === "FOLLOW" ? "Followed you" : "Unfollowed you"}
                        </p>
                      </div>
                      <p className="shrink-0 text-xs text-muted-foreground">
                        {relativeTime(item.detectedAt)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
