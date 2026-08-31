"use client";

import { useEffect, useState } from "react";
import { subscribeToasts, ToastMessage } from "@/lib/toast";
import { cn } from "@/lib/utils";

export function Toaster() {
  const [items, setItems] = useState<ToastMessage[]>([]);

  useEffect(() => subscribeToasts(setItems), []);

  if (items.length === 0) return null;

  return (
    <div className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 flex-col gap-2 lg:bottom-6">
      {items.map((item) => (
        <div
          key={item.id}
          role="status"
          className={cn(
            "rounded-lg border border-border bg-card px-4 py-2.5 text-sm shadow-card-hover",
            item.variant === "success" && "border-success/30 text-success",
            item.variant === "danger" && "border-danger/30 text-danger"
          )}
        >
          {item.text}
        </div>
      ))}
    </div>
  );
}
