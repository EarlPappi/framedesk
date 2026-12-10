import { useQuery } from "@apollo/client/react";
import { useRefetchOnFocus } from "@/lib/hooks/use-refetch-on-focus";
import { WorkspacePermissionsQuery } from "./operations";
import type { WorkspacePermissions } from "./roles";

export const PERMISSIONS_POLL_INTERVAL_MS = 20_000;

/**
 * The viewer's capabilities in a workspace, as last reported by the server.
 *
 * These drive what the interface offers, never what the user may actually
 * do: the server authorises every mutation independently. While permissions
 * are unknown the result is `null` and callers must treat that as no access.
 */
export function useWorkspacePermissions(workspaceId: string) {
  const { data, error, loading, refetch } = useQuery(WorkspacePermissionsQuery, {
    variables: { workspaceId },
    fetchPolicy: "cache-and-network",
    pollInterval: PERMISSIONS_POLL_INTERVAL_MS,
  });
  useRefetchOnFocus(refetch);

  const permissions: WorkspacePermissions | null =
    data?.workspacePermissions.workspaceId === workspaceId ? data.workspacePermissions : null;

  return { permissions, loading: loading && !permissions, error };
}
