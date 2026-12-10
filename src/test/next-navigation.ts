import { useMemo, useSyncExternalStore } from "react";
import { vi } from "vitest";

/** A minimal stand-in for the App Router hooks used by feature components. */
export const routerMock = {
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
};

// Next.js re-renders `useSearchParams` consumers after History API updates.
// Mirror that so URL-driven state behaves as it does in the browser.
const listeners = new Set<() => void>();
const replaceState = window.history.replaceState.bind(window.history);
window.history.replaceState = (...args: Parameters<History["replaceState"]>) => {
  replaceState(...args);
  listeners.forEach((listener) => listener());
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useRouter = () => routerMock;
export const usePathname = () => window.location.pathname;
export const useParams = () => ({});
export function useSearchParams() {
  const search = useSyncExternalStore(subscribe, () => window.location.search);
  return useMemo(() => new URLSearchParams(search), [search]);
}
