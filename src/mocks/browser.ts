import { setupWorker } from "msw/browser";
import { createHandlers } from "./handlers";
import { findPreset } from "./scenarios";
import { MockGraphQLServer } from "./server";

export const mockServer = new MockGraphQLServer();

let started: Promise<void> | null = null;

/** Starts the service worker once and applies a preset from `?scenario=`. */
export function startMockWorker(): Promise<void> {
  started ??= (async () => {
    const preset = findPreset(new URLSearchParams(window.location.search).get("scenario"));
    if (preset) mockServer.updateSettings(preset.settings);

    const worker = setupWorker(...createHandlers(mockServer));
    await worker.start({
      onUnhandledRequest: "bypass",
      quiet: true,
      serviceWorker: { url: "/mockServiceWorker.js" },
    });
  })();
  return started;
}
