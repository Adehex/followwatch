import Image from "next/image";
import { ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

function formatDateRange(start: Date, end: Date): string {
  const sameDay = start.toDateString() === end.toDateString();
  const fmt = (d: Date) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return sameDay ? `Last seen: ${fmt(end)}` : `Unfollowed between ${fmt(start)} and ${fmt(end)}`;
}

export function FollowerCard({
  username,
  displayName,
  profileImageUrl,
  status,
  windowStart,
  windowEnd,
  followedAt,
}: {
  username: string;
  displayName: string;
  profileImageUrl: string | null;
  status?: "unfollowed";
  windowStart?: Date;
  windowEnd?: Date;
  followedAt?: Date;
}) {
  return (
    <Card className="flex items-center gap-4 p-4">
      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-muted">
        {profileImageUrl ? (
          <Image src={profileImageUrl} alt="" fill sizes="48px" className="object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm font-medium text-muted-foreground">
            {displayName.charAt(0)}
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{displayName}</p>
        <p className="truncate text-sm text-muted-foreground">@{username}</p>
        {status === "unfollowed" && windowStart && windowEnd && (
          <div className="mt-1.5 flex items-center gap-2">
            <Badge variant="danger">Unfollowed</Badge>
            <span className="text-xs text-muted-foreground">
              {formatDateRange(windowStart, windowEnd)}
            </span>
          </div>
        )}
        {followedAt && (
          <p className="mt-1 text-xs text-muted-foreground">
            Followed {followedAt.toLocaleDateString(undefined, { month: "short", day: "numeric" })}
          </p>
        )}
      </div>
      <a
        href={`https://x.com/${username}`}
        target="_blank"
        rel="noreferrer"
        className="focus-ring flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-accent hover:bg-accent/10"
      >
        View Profile
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </Card>
  );
}
