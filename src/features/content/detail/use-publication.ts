import { useApolloClient } from "@apollo/client/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { ErrorCode } from "@/graphql/error-codes";
import {
  AMBIGUOUS_ERROR_KINDS,
  classifyError,
  describeError,
  type ApiErrorKind,
} from "@/lib/graphql/errors";
import {
  ContentDetailQuery,
  PublishContentMutation,
  UnpublishContentMutation,
  WorkspaceContentQuery,
} from "../operations";
import type { PublicationOperation } from "../publication-rules";

/**
 * Lifecycle of a publish or unpublish request.
 *
 * A timeout or dropped connection does not tell us whether the server
 * applied the change, so the request moves to `verifying` rather than
 * `failed`. The outcome is then read back from the server. A retry is only
 * offered once the change is known not to have been applied, and it reuses
 * the original idempotency key so the server can never apply it twice.
 */
export type PublicationState =
  | { phase: "idle" }
  | { phase: "pending"; operation: PublicationOperation }
  | { phase: "verifying"; operation: PublicationOperation; idempotencyKey: string }
  | { phase: "unconfirmed"; operation: PublicationOperation; idempotencyKey: string }
  | { phase: "not-applied"; operation: PublicationOperation; idempotencyKey: string }
  | { phase: "failed"; operation: PublicationOperation; kind: ApiErrorKind; message: string };

const TARGET_STATUS = { publish: "PUBLISHED", unpublish: "DRAFT" } as const;
const SUCCESS_TOASTS = {
  publish: { title: "Published", description: (title: string) => `"${title}" is now live.` },
  unpublish: {
    title: "Unpublished",
    description: (title: string) => `"${title}" has been moved back to drafts.`,
  },
} as const;

/** Definitive rejections that mean our copy of the content is out of date. */
const STALE_STATE_ERRORS: ReadonlySet<ApiErrorKind> = new Set([
  ErrorCode.InvalidState,
  ErrorCode.ContentNotReady,
  ErrorCode.NotFound,
]);

function createIdempotencyKey(): string {
  return crypto.randomUUID();
}

export function usePublication(workspaceId: string, contentId: string, contentTitle: string) {
  const client = useApolloClient();
  const titleRef = useRef(contentTitle);
  useEffect(() => {
    titleRef.current = contentTitle;
  });
  const toast = useToast();
  const [state, setState] = useState<PublicationState>({ phase: "idle" });
  const inFlight = useRef(false);

  const refreshContent = useCallback(
    () =>
      client.query({
        query: ContentDetailQuery,
        variables: { workspaceId, id: contentId },
        fetchPolicy: "network-only",
      }),
    [client, workspaceId, contentId],
  );

  // A confirmed outcome is announced the same way however it was confirmed:
  // how the client found out is not the user's concern.
  const announceSuccess = useCallback(
    (operation: PublicationOperation) => {
      const copy = SUCCESS_TOASTS[operation];
      toast({
        tone: "success",
        title: copy.title,
        description: copy.description(titleRef.current),
      });
    },
    [toast],
  );

  const verify = useCallback(
    async (operation: PublicationOperation, idempotencyKey: string) => {
      setState({ phase: "verifying", operation, idempotencyKey });
      try {
        const { data } = await refreshContent();
        if (data?.content?.status === TARGET_STATUS[operation]) {
          setState({ phase: "idle" });
          announceSuccess(operation);
          void client.refetchQueries({ include: [WorkspaceContentQuery] });
        } else {
          setState({ phase: "not-applied", operation, idempotencyKey });
        }
      } catch {
        setState({ phase: "unconfirmed", operation, idempotencyKey });
      }
    },
    [refreshContent, announceSuccess, client],
  );

  const submit = useCallback(
    async (operation: PublicationOperation, idempotencyKey: string) => {
      if (inFlight.current) return;
      inFlight.current = true;
      setState({ phase: "pending", operation });

      try {
        await client.mutate({
          mutation: operation === "publish" ? PublishContentMutation : UnpublishContentMutation,
          variables: { input: { workspaceId, id: contentId, idempotencyKey } },
          // A status change can move items in or out of the active filtered list.
          refetchQueries: [WorkspaceContentQuery],
        });
        setState({ phase: "idle" });
        announceSuccess(operation);
      } catch (error) {
        const kind = classifyError(error) ?? "UNKNOWN";
        if (AMBIGUOUS_ERROR_KINDS.has(kind)) {
          await verify(operation, idempotencyKey);
        } else {
          setState({ phase: "failed", operation, kind, message: describeError(error) });
          if (STALE_STATE_ERRORS.has(kind)) void refreshContent().catch(() => undefined);
        }
      } finally {
        inFlight.current = false;
      }
    },
    [client, workspaceId, contentId, announceSuccess, verify, refreshContent],
  );

  const start = useCallback(
    (operation: PublicationOperation) => void submit(operation, createIdempotencyKey()),
    [submit],
  );

  /** Retries a request known not to have been applied, with its original key. */
  const retry = useCallback(() => {
    if (state.phase === "not-applied") void submit(state.operation, state.idempotencyKey);
  }, [state, submit]);

  const checkAgain = useCallback(() => {
    if (state.phase === "unconfirmed") void verify(state.operation, state.idempotencyKey);
  }, [state, verify]);

  const dismiss = useCallback(() => setState({ phase: "idle" }), []);

  return { state, start, retry, checkAgain, dismiss };
}
