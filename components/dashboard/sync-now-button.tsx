"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";

export function SyncNowButton({ lastSyncAt }: { lastSyncAt: Date | null }) {
  const router = useRouter();
  const [isSyncing, setIsSyncing] = useState(false);
  const [, startTransition] = useTransition();

  async function handleSync() {
    setIsSyncing(true);
    toast("Syncing your followers…");

    try {
      const response = await fetch("/api/sync", { method: "POST" });
      const data = await response.json();

      if (!response.ok) {
        toast(data.error ?? "Sync failed. We'll try again later.", "danger");
        return;
      }

      if (data.status === "baseline") {
        toast("Tracking started. We'll detect future follower changes.", "success");
      } else if (data.status === "no_change") {
        toast("Sync complete — no follower changes since last time.", "success");
      } else {
        toast(
          `Sync complete — +${data.newFollowerCount} new, -${data.unfollowerCount} unfollowers`,
          "success"
        );
      }

      startTransition(() => router.refresh());
    } catch {
      toast("Sync failed. We'll try again later.", "danger");
    } finally {
      setIsSyncing(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <p className="hidden text-xs text-muted-foreground sm:block">
        {lastSyncAt ? `Last synced ${lastSyncAt.toLocaleString()}` : "Not synced yet"}
      </p>
      <Button variant="outline" size="sm" onClick={handleSync} disabled={isSyncing}>
        <RefreshCw className={`h-4 w-4 ${isSyncing ? "animate-spin" : ""}`} />
        {isSyncing ? "Syncing…" : "Sync Now"}
      </Button>
    </div>
  );
}
