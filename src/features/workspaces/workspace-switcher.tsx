"use client";

import { ChevronsUpDown } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkspaces } from "./use-workspaces";

function WorkspaceAvatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="bg-foreground text-background flex size-6 shrink-0 items-center justify-center rounded-md text-[11px] font-semibold"
    >
      {name.slice(0, 1)}
    </span>
  );
}

export function WorkspaceSwitcher({ workspaceId }: { workspaceId: string }) {
  const router = useRouter();
  const { workspaces } = useWorkspaces();
  const current = workspaces?.find((workspace) => workspace.id === workspaceId);

  if (!workspaces) return <Skeleton className="h-9 w-44 rounded-lg" />;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="hover:bg-surface-hover data-[state=open]:bg-surface-hover flex h-9 max-w-56 min-w-0 items-center gap-2 rounded-lg px-1.5 text-sm font-medium transition-colors sm:px-2"
        aria-label={`Workspace: ${current?.name ?? "Unknown"}. Switch workspace`}
      >
        {current && <WorkspaceAvatar name={current.name} />}
        <span className="min-w-0 truncate">{current?.name ?? "Select workspace"}</span>
        <ChevronsUpDown aria-hidden="true" className="text-subtle-foreground size-3.5 shrink-0" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64">
        <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={workspaceId}
          onValueChange={(id) => id !== workspaceId && router.push(`/w/${id}`)}
        >
          {workspaces.map((workspace) => (
            <DropdownMenuRadioItem key={workspace.id} value={workspace.id}>
              <WorkspaceAvatar name={workspace.name} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate">{workspace.name}</span>
                <span className="text-muted-foreground text-xs">
                  {workspace.contentCount} items
                </span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
