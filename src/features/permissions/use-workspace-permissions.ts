import { useQuery } from "@apollo/client/react";
import { useRefetchOnFocus } from "@/lib/hooks/use-refetch-on-focus";
import { WorkspacePermissionsQuery } from "./operations";
import type { WorkspacePermissions } from "./roles";

export const PERMISSIONS_POLL_INTERVAL_MS = 20_000;

export type PermissionsStatus = "loading" | "ready" | "unavailable";

export interface PermissionsState {
  /** Last permissions confirmed by the server, or `null` if none are known. */
  permissions: WorkspacePermissions | null;
  status: PermissionsStatus;
  retry: () => void;
}

/**
 * The viewer's capabilities in a workspace, as last reported by the server.
 *
 * These drive what the interface offers, never what the user may actually
 * do: the server authorises every mutation independently.
 *
 * A failed refresh keeps the last confirmed permissions (Apollo retains data
 * on error with the default error policy), so a transient error doesn't strip
 * the interface. When no permissions have ever been confirmed, the status is
 * `unavailable` and callers must treat that as no access.
 */
export function useWorkspacePermissions(workspaceId: string): PermissionsState {
  const { data, error, refetch } = useQuery(WorkspacePermissionsQuery, {
    variables: { workspaceId },
    fetchPolicy: "cache-and-network",
    pollInterval: PERMISSIONS_POLL_INTERVAL_MS,
  });
  useRefetchOnFocus(refetch);

  const permissions =
    data?.workspacePermissions.workspaceId === workspaceId ? data.workspacePermissions : null;

  const status: PermissionsStatus = permissions ? "ready" : error ? "unavailable" : "loading";
  const retry = () => void refetch().catch(() => undefined);

  return { permissions, status, retry };
}
