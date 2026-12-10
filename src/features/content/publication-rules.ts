import type { ContentListItemFragment } from "@/graphql/__generated__/graphql";
import type { WorkspacePermissions } from "@/features/permissions/roles";
import { ROLE_LABELS } from "@/features/permissions/roles";

export type PublicationOperation = "publish" | "unpublish";

export interface PublicationAvailability {
  operation: PublicationOperation;
  allowed: boolean;
  /** Why the operation is unavailable, phrased for the user. */
  reason: string | null;
}

type PublicationSubject = Pick<ContentListItemFragment, "status" | "processing">;

/**
 * Decides which publication action to offer and whether it is available.
 * This mirrors the server's rules for a better experience; the server
 * remains the authority and may still reject the request.
 */
export function getPublicationAvailability(
  content: PublicationSubject,
  permissions: WorkspacePermissions | null,
): PublicationAvailability {
  const operation: PublicationOperation = content.status === "PUBLISHED" ? "unpublish" : "publish";

  if (!permissions) {
    return { operation, allowed: false, reason: "Checking your permissions…" };
  }

  if (operation === "unpublish") {
    return permissions.canUnpublish
      ? { operation, allowed: true, reason: null }
      : {
          operation,
          allowed: false,
          reason: `Only owners can unpublish. You are ${articleFor(ROLE_LABELS[permissions.role])}.`,
        };
  }

  if (!permissions.canPublish) {
    return {
      operation,
      allowed: false,
      reason: `Only owners can publish. You are ${articleFor(ROLE_LABELS[permissions.role])}.`,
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

function articleFor(word: string): string {
  return `${/^[aeiou]/i.test(word) ? "an" : "a"} ${word.toLowerCase()}`;
}
