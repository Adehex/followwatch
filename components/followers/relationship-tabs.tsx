"use client";

import { useRouter, usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { RelationshipCategory } from "@/lib/queries/relationships";

const TABS: { value: RelationshipCategory; label: string; description: string }[] = [
  { value: "mutual", label: "Mutual", description: "You follow each other" },
  { value: "you_follow", label: "You Follow", description: "They don't follow back" },
  { value: "they_follow", label: "They Follow", description: "You don't follow back" },
];

export function RelationshipTabs({ active }: { active: RelationshipCategory }) {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <div className="flex flex-wrap gap-2">
      {TABS.map((tab) => (
        <button
          key={tab.value}
          onClick={() => router.push(`${pathname}?tab=${tab.value}`)}
          className={cn(
            "focus-ring rounded-lg border px-4 py-2 text-left text-sm transition-colors",
            active === tab.value
              ? "border-accent bg-accent/10 text-accent"
              : "border-border bg-card text-muted-foreground hover:bg-muted"
          )}
        >
          <span className="block font-medium">{tab.label}</span>
          <span className="block text-xs opacity-80">{tab.description}</span>
        </button>
      ))}
    </div>
  );
}
