import { ApolloClient, ApolloLink, HttpLink, InMemoryCache } from "@apollo/client";
import { ErrorLink } from "@apollo/client/link/error";
import { ErrorCode } from "@/graphql/error-codes";
import { GRAPHQL_ENDPOINT } from "@/graphql/endpoint";
import { WorkspacePermissionsQuery } from "@/features/permissions/operations";
import { hasErrorCode } from "@/lib/graphql/errors";
import { TimeoutLink } from "./timeout-link";

export interface CreateApolloClientOptions {
  uri?: string;
  queryTimeoutMs?: number;
  mutationTimeoutMs?: number;
}

export function createCache(): InMemoryCache {
  return new InMemoryCache({
    typePolicies: {
      // Content is addressed by workspace and id throughout the API, and the
      // cache uses the same identity, so records from different workspaces
      // can never merge even if their ids collide.
      Content: { keyFields: ["workspaceId", "id"] },
      // Permissions have no id of their own; they are identified by workspace.
      WorkspacePermissions: { keyFields: ["workspaceId"] },
      // Processing is embedded in Content and always replaced as a whole.
      Processing: { merge: true },
      Query: {
        fields: {
          // Lists are cached per workspace and filter combination, so a
          // response for one workspace can never be read by another.
          workspaceContent: { keyArgs: ["workspaceId", "filter"] },
        },
      },
    },
  });
}

/**
 * Any FORBIDDEN response means the client's view of its permissions is
 * stale. Refetching them lets every permission-aware component re-render
 * from the server's current answer.
 */
const permissionRefreshLink = new ErrorLink(({ error, operation }) => {
  if (hasErrorCode(error, ErrorCode.Forbidden)) {
    void operation.client.refetchQueries({ include: [WorkspacePermissionsQuery] });
  }
});

export function createApolloClient({
  uri = GRAPHQL_ENDPOINT,
  queryTimeoutMs = 15_000,
  mutationTimeoutMs = 6_000,
}: CreateApolloClientOptions = {}): ApolloClient {
  return new ApolloClient({
    cache: createCache(),
    link: ApolloLink.from([
      permissionRefreshLink,
      new TimeoutLink({ queryTimeoutMs, mutationTimeoutMs }),
      new HttpLink({ uri }),
    ]),
  });
}
