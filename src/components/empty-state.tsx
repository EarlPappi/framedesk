import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  role?: "status" | "alert";
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  role,
}: EmptyStateProps) {
  return (
    <div
      role={role}
      className={cn(
        "border-border-strong flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-14 text-center",
        className,
      )}
    >
      <div className="bg-surface-muted text-muted-foreground ring-border mb-4 flex size-11 items-center justify-center rounded-full ring-1">
        <Icon aria-hidden="true" className="size-5" />
      </div>
      <h2 className="text-[15px] font-semibold">{title}</h2>
      {description && <p className="text-muted-foreground mt-1 max-w-sm text-sm">{description}</p>}
      {action && <div className="mt-5 flex gap-2">{action}</div>}
    </div>
  );
}
