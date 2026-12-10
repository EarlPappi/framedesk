import { useEffect } from "react";

export const PROCESSING_POLL_INTERVAL_MS = 2500;

/** Skips poll attempts while the tab is hidden; they resume when it is visible. */
export function isDocumentHidden(): boolean {
  return typeof document !== "undefined" && document.visibilityState === "hidden";
}

/**
 * Polls a query only while some of its content is processing, so progress
 * and the publish action update without a manual refresh, and polling stops
 * as soon as there is nothing left to watch.
 */
export function useProcessingPolling(
  active: boolean,
  startPolling: (intervalMs: number) => void,
  stopPolling: () => void,
): void {
  useEffect(() => {
    if (!active) return;
    startPolling(PROCESSING_POLL_INTERVAL_MS);
    return () => stopPolling();
  }, [active, startPolling, stopPolling]);
}
