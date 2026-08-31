import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";

// A hand-built illustrative mockup (not a screenshot of the real dashboard,
// and not real follower data) used purely to give the hero section
// something concrete to show above the fold.
const BARS = [38, 44, 41, 52, 49, 61, 58, 67, 63, 72, 70, 81];

export function DashboardPreview() {
  return (
    <Card className="relative overflow-hidden p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground">Follower Growth</p>
          <p className="font-display text-2xl font-semibold">12,482</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
          <ArrowUpRight className="h-3.5 w-3.5" />
          +4.2%
        </span>
      </div>

      <div className="mt-6 flex h-28 items-end gap-1.5">
        {BARS.map((height, i) => (
          <div
            key={i}
            className="flex-1 rounded-t-sm bg-accent/80"
            style={{ height: `${height}%` }}
          />
        ))}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 border-t border-border pt-6">
        <div className="rounded-xl bg-muted p-3">
          <p className="text-xs text-muted-foreground">New followers</p>
          <p className="mt-1 flex items-center gap-1 font-display text-lg font-semibold text-success">
            <ArrowUpRight className="h-4 w-4" /> 128
          </p>
        </div>
        <div className="rounded-xl bg-muted p-3">
          <p className="text-xs text-muted-foreground">Unfollowers</p>
          <p className="mt-1 flex items-center gap-1 font-display text-lg font-semibold text-danger">
            <ArrowDownRight className="h-4 w-4" /> 31
          </p>
        </div>
      </div>
    </Card>
  );
}
