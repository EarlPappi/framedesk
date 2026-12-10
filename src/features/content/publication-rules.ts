import type { ContentListItemFragment } from "@/graphql/__generated__/graphql";
import type { WorkspacePermissions } from "@/features/permissions/roles";

export type PublicationOperation = "publish" | "unpublish";

export interface PublicationAvailability {
  operation: PublicationOperation;
  allowed: boolean;
  /** Why the operation is unavailable, phrased for the user. */
  reason: string | null;
}

export const PERMISSIONS_UNAVAILABLE_REASON =
  "We couldn't confirm your permissions, so publishing is unavailable for now.";

const ACCESS_HINT = "Ask a workspace owner if you need access.";

/** User-facing copy for publication actions the viewer is not permitted to take. */
export const PERMISSION_REQUIRED: Record<PublicationOperation, { title: string; reason: string }> =
  {
    publish: {
      title: "You don't have permission to publish",
      reason: `Only workspace owners can publish content. ${ACCESS_HINT}`,
    },
    unpublish: {
      title: "You don't have permission to unpublish",
      reason: `Only workspace owners can unpublish content. ${ACCESS_HINT}`,
    },
  };

type PublicationSubject = Pick<ContentListItemFragment, "status" | "processing">;

/**
 * Decides which publication action to offer and whether it is available.
 * This mirrors the server's rules for a better experience; the server
 * remains the authority and may still reject the request.
 */
export function getPublicationAvailability(
  content: PublicationSubject,
  permissions: WorkspacePermissions | null,
  permissionsUnavailable = false,
): PublicationAvailability {
  const operation: PublicationOperation = content.status === "PUBLISHED" ? "unpublish" : "publish";

  if (!permissions) {
    return {
      operation,
      allowed: false,
      reason: permissionsUnavailable
        ? PERMISSIONS_UNAVAILABLE_REASON
        : "Checking your permissions…",
    };
  }

  if (operation === "unpublish") {
    return permissions.canUnpublish
      ? { operation, allowed: true, reason: null }
      : {
          operation,
          allowed: false,
          reason: PERMISSION_REQUIRED.unpublish.reason,
        };
  }

  if (!permissions.canPublish) {
    return {
      operation,
      allowed: false,
      reason: PERMISSION_REQUIRED.publish.reason,
    };
  }

  switch (content.processing.status) {
    case "QUEUED":
      return {
        operation,
        allowed: false,
        reason: "Waiting to be processed. Publishing unlocks when it's ready.",
      };
    case "PROCESSING":
      return {
        operation,
        allowed: false,
        reason: `Processing ${content.processing.progress}%. Publishing unlocks when it's ready.`,
      };
    case "FAILED":
      return {
        operation,
        allowed: false,
        reason: "Processing failed. Upload a new source file to publish.",
      };
    case "READY":
      return { operation, allowed: true, reason: null };
  }
}
