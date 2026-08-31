"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/lib/toast";

type PendingAction = "disconnect" | "delete" | null;

export function DangerZone() {
  const router = useRouter();
  const [pending, setPending] = useState<PendingAction>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function runAction(action: PendingAction) {
    if (!action) return;
    setIsLoading(true);
    try {
      const endpoint = action === "disconnect" ? "/api/account/disconnect" : "/api/account/delete";
      const response = await fetch(endpoint, { method: "POST" });
      if (!response.ok) {
        toast("Something went wrong. Please try again.", "danger");
        return;
      }
      toast(action === "disconnect" ? "Account disconnected" : "Data deleted", "success");
      router.push("/");
    } catch {
      toast("Something went wrong. Please try again.", "danger");
    } finally {
      setIsLoading(false);
      setPending(null);
    }
  }

  return (
    <Card className="border-danger/30">
      <CardHeader>
        <CardTitle className="text-danger">Danger Zone</CardTitle>
        <CardDescription>These actions can&apos;t be undone.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 sm:flex-row">
        <Button variant="outline" onClick={() => setPending("disconnect")}>
          Disconnect X
        </Button>
        <Button variant="danger" onClick={() => setPending("delete")}>
          Delete My Data
        </Button>
      </CardContent>

      <ConfirmDialog
        open={pending === "disconnect"}
        title="Disconnect your X account?"
        description="We'll stop syncing your followers and remove your stored access tokens. Your follower history stays put in case you reconnect later."
        confirmLabel="Disconnect"
        onConfirm={() => runAction("disconnect")}
        onCancel={() => setPending(null)}
        isLoading={isLoading}
      />
      <ConfirmDialog
        open={pending === "delete"}
        title="Delete all your data?"
        description="This permanently deletes your follower snapshots, activity history, relationship data, and account — there's no way to recover it afterward."
        confirmLabel="Delete everything"
        onConfirm={() => runAction("delete")}
        onCancel={() => setPending(null)}
        isLoading={isLoading}
      />
    </Card>
  );
}
