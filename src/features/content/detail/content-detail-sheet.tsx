"use client";

import { useQuery } from "@apollo/client/react";
import { CloudOff, FileQuestion, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip } from "@/components/ui/tooltip";
import type { ContentDetailFragment } from "@/graphql/__generated__/graphql";
import { ErrorCode } from "@/graphql/error-codes";
import { useDevSettings } from "@/features/dev-tools/dev-settings";
import type { WorkspacePermissions } from "@/features/permissions/roles";
import { useWorkspacePermissions } from "@/features/permissions/use-workspace-permissions";
import { describeError, hasErrorCode } from "@/lib/graphql/errors";
import { ContentThumbnail } from "../components/content-thumbnail";
import { ProcessingIndicator, VisibilityLabel } from "../components/status-badges";
import { ContentDetailQuery } from "../operations";
import {
  CONTENT_TYPE_LABELS,
  formatDateTime,
  formatDuration,
  PROCESSING_STATUS,
  VISIBILITY,
} from "../presentation";
import { MetadataForm } from "./metadata-form";
import { PublicationPanel } from "./publication-panel";

export const PROCESSING_POLL_INTERVAL_MS = 3000;

interface ContentDetailSheetProps {
  workspaceId: string;
  contentId: string;
}

export function ContentDetailSheet({ workspaceId, contentId }: ContentDetailSheetProps) {
  const router = useRouter();
  const { permissions } = useWorkspacePermissions(workspaceId);

  const { data, error, loading, refetch, startPolling, stopPolling } = useQuery(
    ContentDetailQuery,
    {
      variables: { workspaceId, id: contentId },
      fetchPolicy: "cache-and-network",
      errorPolicy: "all",
    },
  );

  // Defence in depth: only render content that belongs to the routed workspace.
  const content = data?.content?.workspaceId === workspaceId ? data.content : null;
  const isProcessing = content?.processing.status === "PROCESSING";

  // Poll while processing so the publish action unlocks without a reload.
  useEffect(() => {
    if (!isProcessing) return;
    startPolling(PROCESSING_POLL_INTERVAL_MS);
    return () => stopPolling();
  }, [isProcessing, startPolling, stopPolling]);

  const close = () => {
    const query = window.location.search;
    router.push(`/w/${workspaceId}${query}`, { scroll: false });
  };

  let body: ReactNode;
  if (content) {
    body = <ContentDetailView content={content} permissions={permissions} />;
  } else if (hasErrorCode(error, ErrorCode.NotFound)) {
    body = (
      <EmptyState
        className="m-5"
        icon={FileQuestion}
        title="Content not found"
        description="It may have been deleted, or it belongs to a different workspace."
        action={<Button onClick={close}>Back to content</Button>}
      />
    );
  } else if (error && !loading) {
    body = (
      <EmptyState
        className="m-5"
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
    );
  } else {
    body = <DetailSkeleton />;
  }

  return (
    <Sheet
      open
      modal={false}
      className="sm:top-16"
      onOpenChange={(open) => !open && close()}
      title={content?.title ?? (loading ? "Loading…" : "Content")}
      description={content ? CONTENT_TYPE_LABELS[content.type] : undefined}
    >
      {body}
    </Sheet>
  );
}

function ContentDetailView({
  content,
  permissions,
}: {
  content: ContentDetailFragment;
  permissions: WorkspacePermissions | null;
}) {
  const { bypassClientGuards } = useDevSettings();
  const [editing, setEditing] = useState(false);
  const canEdit = Boolean(permissions?.canEditMetadata) || bypassClientGuards;
  const duration = formatDuration(content.durationSeconds);

  return (
    <div className="flex flex-col gap-6 p-5">
      <div className="relative">
        <ContentThumbnail
          url={content.thumbnailUrl}
          type={content.type}
          sizes="(max-width: 640px) 100vw, 520px"
          className="w-full rounded-xl"
        />
        {duration && (
          <span className="absolute right-2.5 bottom-2.5 rounded-md bg-black/70 px-1.5 py-0.5 text-xs font-medium text-white tabular-nums">
            {duration}
          </span>
        )}
      </div>

      {content.processing.status !== "READY" && (
        <div
          className="border-border flex items-center justify-between gap-4 rounded-xl border px-4 py-3"
          aria-live="polite"
        >
          <div className="flex flex-col">
            <span className="text-[13px] font-medium">
              {PROCESSING_STATUS[content.processing.status].label}
            </span>
            <span className="text-muted-foreground text-xs">
              {content.processing.status === "FAILED"
                ? "The source file couldn't be processed."
                : "This updates automatically."}
            </span>
          </div>
          <ProcessingIndicator processing={content.processing} />
        </div>
      )}

      <PublicationPanel content={content} permissions={permissions} />

      <section aria-labelledby="details-heading" className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 id="details-heading" className="text-sm font-semibold">
            Details
          </h3>
          {!editing &&
            (canEdit ? (
              <Button size="sm" onClick={() => setEditing(true)}>
                <Pencil />
                Edit
              </Button>
            ) : (
              <Tooltip content="Your role can view this content but not edit it.">
                <span tabIndex={0} className="text-muted-foreground rounded text-xs">
                  View only
                </span>
              </Tooltip>
            ))}
        </div>

        {editing ? (
          <MetadataForm content={content} canEdit={canEdit} onClose={() => setEditing(false)} />
        ) : (
          <div className="flex flex-col gap-4">
            <div>
              <h4 className="text-lg leading-snug font-semibold tracking-tight">{content.title}</h4>
              <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed whitespace-pre-line">
                {content.description || "No description."}
              </p>
            </div>
            {content.tags.length > 0 && (
              <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
                {content.tags.map((tag) => (
                  <li
                    key={tag}
                    className="bg-surface-muted text-muted-foreground rounded-md px-2 py-0.5 text-xs"
                  >
                    #{tag}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      <dl className="border-border grid grid-cols-2 gap-x-4 gap-y-3 border-t pt-5 text-[13px]">
        <DetailItem label="Type">{CONTENT_TYPE_LABELS[content.type]}</DetailItem>
        <DetailItem label="Visibility">
          <span title={VISIBILITY[content.visibility].description}>
            <VisibilityLabel visibility={content.visibility} />
          </span>
        </DetailItem>
        <DetailItem label="Author">{content.author}</DetailItem>
        <DetailItem label="Duration">{duration ?? "—"}</DetailItem>
        <DetailItem label="Created">{formatDateTime(content.createdAt)}</DetailItem>
        <DetailItem label="Last updated">{formatDateTime(content.updatedAt)}</DetailItem>
        <DetailItem label="Revision">{content.version}</DetailItem>
        <DetailItem label="ID">
          <span className="font-mono text-xs">{content.id}</span>
        </DetailItem>
      </dl>
    </div>
  );
}

function DetailItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="text-foreground">{children}</dd>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div role="status" aria-label="Loading content" className="flex flex-col gap-6 p-5">
      <Skeleton className="aspect-video w-full rounded-xl" />
      <div className="border-border flex items-center justify-between rounded-xl border p-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <Skeleton className="h-9 w-24 rounded-lg" />
      </div>
      <div className="flex flex-col gap-2.5">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-5/6" />
      </div>
      <div className="border-border grid grid-cols-2 gap-4 border-t pt-5">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="flex flex-col gap-1.5">
            <Skeleton className="h-2.5 w-14" />
            <Skeleton className="h-3.5 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}
