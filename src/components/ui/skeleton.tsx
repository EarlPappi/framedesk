import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <div
      aria-hidden="true"
      style={style}
      className={cn(
        "bg-surface-muted relative overflow-hidden rounded-md",
        "after:animate-sweep after:absolute after:inset-0 after:-translate-x-full",
        "after:via-foreground/[0.06] after:bg-gradient-to-r after:from-transparent after:to-transparent",
        className,
      )}
    />
  );
}
