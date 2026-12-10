import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const TONES = {
  neutral: "bg-surface-muted text-muted-foreground ring-border",
  accent: "bg-accent-soft text-accent-soft-foreground ring-transparent",
  success: "bg-success-soft text-success-foreground ring-transparent",
  warning: "bg-warning-soft text-warning-foreground ring-transparent",
  danger: "bg-danger-soft text-danger-foreground ring-transparent",
  info: "bg-info-soft text-info-foreground ring-transparent",
} as const;

export type BadgeTone = keyof typeof TONES;

export interface BadgeProps extends ComponentProps<"span"> {
  tone?: BadgeTone;
  dot?: boolean;
}

export function Badge({
  tone = "neutral",
  dot = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full px-2 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        TONES[tone],
        className,
      )}
      {...props}
    >
      {dot && <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
