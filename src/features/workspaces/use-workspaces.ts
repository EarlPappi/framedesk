import { useQuery } from "@apollo/client/react";
import { WorkspacesQuery } from "./operations";

export function useWorkspaces() {
  const { data, loading, error, refetch } = useQuery(WorkspacesQuery, {
    fetchPolicy: "cache-first",
  });
  return { workspaces: data?.workspaces ?? null, loading, error, refetch };
}
