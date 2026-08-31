import { Sidebar } from "./sidebar";
import { MobileNav } from "./mobile-nav";
import { SyncNowButton } from "@/components/dashboard/sync-now-button";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export function DashboardShell({
  activePath,
  username,
  lastSyncAt,
  children,
}: {
  activePath: string;
  username: string;
  lastSyncAt: Date | null;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar activePath={activePath} />
      <div className="flex-1">
        <header className="flex items-center justify-between border-b border-border bg-card px-6 py-4">
          <div>
            <p className="text-sm text-muted-foreground">Signed in as</p>
            <p className="font-medium">@{username}</p>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <SyncNowButton lastSyncAt={lastSyncAt} />
          </div>
        </header>
        <main className="px-6 py-8 pb-24 lg:pb-8">{children}</main>
      </div>
      <MobileNav />
    </div>
  );
}
