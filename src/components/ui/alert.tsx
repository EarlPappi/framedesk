import { AlertTriangle, CircleAlert, Info, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const TONES: Record<"info" | "warning" | "danger", { className: string; icon: LucideIcon }> = {
  info: { className: "bg-info-soft text-info-foreground", icon: Info },
  warning: { className: "bg-warning-soft text-warning-foreground", icon: AlertTriangle },
  danger: { className: "bg-danger-soft text-danger-foreground", icon: CircleAlert },
};

interface AlertProps {
  tone?: keyof typeof TONES;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
  /** Use "alert" for messages that need immediate attention. */
  role?: "status" | "alert";
}

export function Alert({
  tone = "info",
  title,
  children,
  action,
  className,
  role = "status",
}: AlertProps) {
  const { className: toneClassName, icon: Icon } = TONES[tone];
  return (
    <div
      role={role}
      className={cn("flex gap-3 rounded-lg px-3.5 py-3 text-sm", toneClassName, className)}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-medium">{title}</p>
        {children && <div className="mt-0.5 opacity-90">{children}</div>}
        {action && <div className="mt-2.5 flex flex-wrap gap-2">{action}</div>}
      </div>
    </div>
  );
}
