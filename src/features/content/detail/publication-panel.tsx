"use client";

import { Globe, Lock, ShieldAlert } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { ContentDetailFragment } from "@/graphql/__generated__/graphql";
import { useDevSettings } from "@/features/dev-tools/dev-settings";
import type { WorkspacePermissions } from "@/features/permissions/roles";
import { PublicationBadge } from "../components/status-badges";
import { formatDateTime } from "../presentation";
import { getPublicationAvailability } from "../publication-rules";
import { usePublication } from "./use-publication";

const ACTION_LABELS = {
  publish: { idle: "Publish", busy: "Publishing…" },
  unpublish: { idle: "Unpublish", busy: "Unpublishing…" },
} as const;

interface PublicationPanelProps {
  content: ContentDetailFragment;
  permissions: WorkspacePermissions | null;
}

export function PublicationPanel({ content, permissions }: PublicationPanelProps) {
  const { bypassClientGuards } = useDevSettings();
  const { state, start, retry, checkAgain, dismiss } = usePublication(
    content.workspaceId,
    content.id,
  );
  const availability = getPublicationAvailability(content, permissions);
  const { operation } = availability;

  const busy = state.phase === "pending" || state.phase === "verifying";
  // While the outcome of a previous request is unknown, a new one must not be sent.
  const blockedByUncertainty = state.phase === "unconfirmed" || state.phase === "not-applied";
  const guardBypassed = !availability.allowed && bypassClientGuards;
  const canAct = (availability.allowed || guardBypassed) && !busy && !blockedByUncertainty;
  const reasonId = `publication-reason-${content.id}`;

  return (
    <section
      aria-labelledby="publication-heading"
      className="border-border bg-surface-muted/40 rounded-xl border p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 id="publication-heading" className="text-muted-foreground text-[13px] font-medium">
            Publication
          </h3>
          <div className="flex items-center gap-2">
            <PublicationBadge status={content.status} />
            {content.publishedAt && (
              <span className="text-muted-foreground text-xs">
                since {formatDateTime(content.publishedAt)}
              </span>
            )}
          </div>
        </div>
        <Button
          variant={operation === "publish" ? "primary" : "secondary"}
          disabled={!canAct}
          loading={busy}
          aria-describedby={availability.reason ? reasonId : undefined}
          onClick={() => start(operation)}
        >
          {!busy && (operation === "publish" ? <Globe /> : <Lock />)}
          {busy ? ACTION_LABELS[state.operation].busy : ACTION_LABELS[operation].idle}
        </Button>
      </div>

      {availability.reason && (
        <p id={reasonId} className="text-muted-foreground mt-3 text-[13px]">
          {availability.reason}
        </p>
      )}

      {guardBypassed && (
        <p className="text-warning-foreground mt-2 flex items-center gap-1.5 text-xs font-medium">
          <ShieldAlert aria-hidden="true" className="size-3.5" />
          Client guard bypassed. The server will decide.
        </p>
      )}

      <div aria-live="polite" className="mt-3 flex flex-col gap-2 empty:hidden">
        {state.phase === "verifying" && (
          <Alert tone="info" title="Confirming with the server">
            <span className="inline-flex items-center gap-2">
              <Spinner className="size-3.5" />
              The response timed out. Checking whether the change was applied…
            </span>
          </Alert>
        )}

        {state.phase === "unconfirmed" && (
          <Alert
            tone="warning"
            title="We couldn't confirm the outcome"
            action={
              <Button size="sm" onClick={checkAgain}>
                Check again
              </Button>
            }
          >
            The server didn&apos;t respond, so this change may or may not have been applied. We
            won&apos;t resend it until we know.
          </Alert>
        )}

        {state.phase === "not-applied" && (
          <Alert
            tone="warning"
            title={`${state.operation === "publish" ? "Publishing" : "Unpublishing"} didn't go through`}
            action={
              <>
                <Button size="sm" variant="primary" onClick={retry}>
                  Try again
                </Button>
                <Button size="sm" variant="ghost" onClick={dismiss}>
                  Dismiss
                </Button>
              </>
            }
          >
            The server confirmed the change was not applied. Retrying is safe.
          </Alert>
        )}

        {state.phase === "failed" && (
          <Alert
            tone="danger"
            role="alert"
            title={`Couldn't ${state.operation}`}
            action={
              <Button size="sm" variant="ghost" onClick={dismiss}>
                Dismiss
              </Button>
            }
          >
            {state.message}
          </Alert>
        )}
      </div>
    </section>
  );
}
