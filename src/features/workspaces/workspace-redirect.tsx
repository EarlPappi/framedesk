"use client";

import { CloudOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { describeError } from "@/lib/graphql/errors";
import { LAST_WORKSPACE_STORAGE_KEY } from "./last-workspace";
import { useWorkspaces } from "./use-workspaces";

/** Sends the user to their last workspace, or the first available one. */
export function WorkspaceRedirect() {
  const router = useRouter();
  const { workspaces, error, refetch } = useWorkspaces();

  useEffect(() => {
    if (!workspaces?.length) return;
    const last = window.localStorage.getItem(LAST_WORKSPACE_STORAGE_KEY);
    const target = workspaces.find((workspace) => workspace.id === last) ?? workspaces[0];
    router.replace(`/w/${target.id}${window.location.search}`);
  }, [workspaces, router]);

  if (error) {
    return (
      <main className="mx-auto max-w-xl px-6 py-24">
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
      </main>
    );
  }

  if (workspaces?.length === 0) {
    return (
      <main className="mx-auto max-w-xl px-6 py-24">
        <EmptyState
          icon={CloudOff}
          title="No workspaces"
          description="You are not a member of any workspace yet."
        />
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh items-center justify-center" role="status">
      <Spinner className="text-muted-foreground" />
      <span className="sr-only">Opening workspace…</span>
    </main>
  );
}
