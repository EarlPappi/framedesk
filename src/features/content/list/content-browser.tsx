"use client";

import { NetworkStatus } from "@apollo/client";
import { useApolloClient, useQuery } from "@apollo/client/react";
import { CloudOff, FolderOpen, RefreshCw, SearchX } from "lucide-react";
import { useParams } from "next/navigation";
import { useCallback } from "react";
import { EmptyState } from "@/components/empty-state";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ErrorCode } from "@/graphql/error-codes";
import { describeError, hasErrorCode } from "@/lib/graphql/errors";
import { WorkspaceContentQuery } from "../operations";
import { isDocumentHidden, useProcessingPolling } from "../use-processing-polling";
import { toFilterVariables, useContentFilters } from "../use-content-filters";
import { ContentListSkeleton } from "./content-skeleton";
import { ContentCardList, ContentTable } from "./content-table";
import { ContentToolbar } from "./content-toolbar";

interface ContentBrowserProps {
  workspaceId: string;
  workspaceName: string;
}

export function ContentBrowser({ workspaceId, workspaceName }: ContentBrowserProps) {
  const {
    filters,
    searchDraft,
    setSearchDraft,
    setFilters,
    clearFilters,
    activeCount,
    queryString,
  } = useContentFilters();
  const params = useParams<{ contentId?: string }>();

  const client = useApolloClient();
  const variables = { workspaceId, filter: toFilterVariables(filters) };
  const { data, error, loading, networkStatus, refetch, startPolling, stopPolling } = useQuery(
    WorkspaceContentQuery,
    {
      variables,
      fetchPolicy: "cache-and-network",
      nextFetchPolicy: "cache-first",
      errorPolicy: "all",
      notifyOnNetworkStatusChange: true,
      skipPollAttempt: isDocumentHidden,
    },
  );

  // A failed refresh reports no data. Fall back to what is cached for these
  // exact variables, so a temporary outage doesn't hide results we already have.
  const result =
    data ?? (error ? client.readQuery({ query: WorkspaceContentQuery, variables }) : null);

  // The cache is keyed by workspace, so this guard should never discard
  // anything. It exists so a regression cannot leak another workspace's items.
  const items = result?.workspaceContent.filter((item) => item.workspaceId === workspaceId) ?? null;
  useProcessingPolling(
    Boolean(items?.some((item) => item.processing.status === "PROCESSING")),
    startPolling,
    stopPolling,
  );

  // Background polls stay silent; only user-visible reloads show progress.
  const isRefreshing =
    Boolean(items) &&
    (networkStatus === NetworkStatus.refetch || networkStatus === NetworkStatus.setVariables);
  const hasPartialThumbnails = hasErrorCode(error, ErrorCode.ThumbnailUnavailable);

  const hrefFor = useCallback(
    (id: string) => `/w/${workspaceId}/content/${id}${queryString ? `?${queryString}` : ""}`,
    [workspaceId, queryString],
  );

  return (
    <section aria-labelledby="content-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 id="content-heading" className="text-xl font-semibold tracking-tight">
            Content
          </h1>
          <p className="text-muted-foreground mt-0.5 text-sm">
            {items ? `${items.length} ${items.length === 1 ? "item" : "items"}` : "Loading"} in{" "}
            {workspaceName}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            aria-live="polite"
            className="text-muted-foreground flex items-center gap-1.5 text-xs"
          >
            {isRefreshing && (
              <>
                <Spinner className="size-3.5" />
                Updating
              </>
            )}
          </span>
          <Button
            size="sm"
            onClick={() => void refetch()}
            disabled={networkStatus === NetworkStatus.refetch}
            aria-label="Refresh content"
          >
            <RefreshCw />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        </div>
      </div>

      <ContentToolbar
        filters={filters}
        searchDraft={searchDraft}
        onSearchDraftChange={setSearchDraft}
        activeCount={activeCount}
        onChange={setFilters}
        onClear={clearFilters}
      />

      {hasPartialThumbnails && items && (
        <Alert tone="warning" title="Some thumbnails couldn't be loaded">
          The rest of the content is up to date. Thumbnails will return when the image service
          recovers.
        </Alert>
      )}

      {items === null ? (
        error && !loading ? (
          <EmptyState
            role="alert"
            icon={CloudOff}
            title="Content couldn't be loaded"
            description={describeError(error)}
            action={
              <Button variant="primary" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : (
          <ContentListSkeleton />
        )
      ) : items.length === 0 ? (
        activeCount > 0 ? (
          <EmptyState
            icon={SearchX}
            title="No matching content"
            description="Try a different search or remove some filters."
            action={<Button onClick={clearFilters}>Clear filters</Button>}
          />
        ) : (
          <EmptyState
            icon={FolderOpen}
            title="No content yet"
            description="Content uploaded to this workspace will appear here."
          />
        )
      ) : (
        <>
          {error && !hasPartialThumbnails && (
            <Alert
              tone="warning"
              title="Showing saved results"
              action={
                <Button size="sm" onClick={() => void refetch()}>
                  Retry
                </Button>
              }
            >
              {describeError(error)}
            </Alert>
          )}
          <ContentTable items={items} hrefFor={hrefFor} selectedId={params.contentId ?? null} />
          <ContentCardList items={items} hrefFor={hrefFor} selectedId={params.contentId ?? null} />
        </>
      )}
    </section>
  );
}
