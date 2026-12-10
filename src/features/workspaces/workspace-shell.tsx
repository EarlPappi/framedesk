"use client";

import { CloudOff, FolderX } from "lucide-react";
import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { EmptyState } from "@/components/empty-state";
import { AppHeader } from "@/components/shell/app-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ContentBrowser } from "@/features/content/list/content-browser";
import { ContentListSkeleton } from "@/features/content/list/content-skeleton";
import { ScenarioPanel } from "@/features/dev-tools/scenario-panel";
import { RoleIndicator } from "@/features/permissions/role-indicator";
import { describeError } from "@/lib/graphql/errors";
import { LAST_WORKSPACE_STORAGE_KEY } from "./last-workspace";
import { useWorkspaces } from "./use-workspaces";
import { WorkspaceSwitcher } from "./workspace-switcher";

interface WorkspaceShellProps {
  workspaceId: string;
  /** The routed detail panel, rendered over the list. */
  children: ReactNode;
}

export function WorkspaceShell({ workspaceId, children }: WorkspaceShellProps) {
  const { workspaces, error, refetch } = useWorkspaces();
  const workspace = workspaces?.find((candidate) => candidate.id === workspaceId) ?? null;

  useEffect(() => {
    if (workspace) window.localStorage.setItem(LAST_WORKSPACE_STORAGE_KEY, workspace.id);
  }, [workspace]);

  let body: ReactNode;
  if (!workspaces) {
    body = error ? (
      <EmptyState
        role="alert"
        icon={CloudOff}
        title="Workspaces couldn't be loaded"
        description={describeError(error)}
        action={
          <Button variant="primary" onClick={() => void refetch()}>
            Try again
          </Button>
        }
      />
    ) : (
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-3.5 w-48" />
        </div>
        <Skeleton className="h-9 w-full max-w-xl rounded-lg" />
        <ContentListSkeleton />
      </div>
    );
  } else if (!workspace) {
    body = (
      <EmptyState
        icon={FolderX}
        title="Workspace not found"
        description="It may have been removed, or you may not have access to it."
        action={
          <Button asChild variant="primary">
            <Link href="/">Go to your workspaces</Link>
          </Button>
        }
      />
    );
  } else {
    // Keyed by workspace so no local UI state carries over between workspaces.
    body = (
      <ContentBrowser
        key={workspace.id}
        workspaceId={workspace.id}
        workspaceName={workspace.name}
      />
    );
  }

  return (
    <>
      <AppHeader
        workspaceSwitcher={<WorkspaceSwitcher workspaceId={workspaceId} />}
        roleIndicator={workspace && <RoleIndicator workspaceId={workspace.id} />}
        actions={<ScenarioPanel />}
      />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{body}</main>
      {workspace && children}
    </>
  );
}
