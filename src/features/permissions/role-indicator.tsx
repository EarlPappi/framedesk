"use client";

import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip } from "@/components/ui/tooltip";
import { ROLE_LABELS, ROLE_SUMMARIES } from "./roles";
import { useWorkspacePermissions } from "./use-workspace-permissions";

export function RoleIndicator({ workspaceId }: { workspaceId: string }) {
  const { permissions } = useWorkspacePermissions(workspaceId);
  if (!permissions) return <Skeleton className="h-6 w-20 rounded-full" />;

  return (
    <Tooltip content={ROLE_SUMMARIES[permissions.role]}>
      <Badge tone="accent" tabIndex={0} aria-live="polite" className="shrink-0 cursor-default">
        <ShieldCheck aria-hidden="true" className="size-3.5" />
        {ROLE_LABELS[permissions.role]}
      </Badge>
    </Tooltip>
  );
}
