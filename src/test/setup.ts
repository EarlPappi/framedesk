import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, vi } from "vitest";
import { mswServer } from "./msw";

vi.mock("next/navigation", () => import("./next-navigation"));

beforeAll(() => mswServer.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  mswServer.resetHandlers();
});
afterAll(() => mswServer.close());

// jsdom does not implement these browser APIs, which Radix relies on.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.scrollIntoView ??= () => {};
