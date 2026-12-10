import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  ContentFilter,
  ContentType,
  PublicationStatus,
  Visibility,
} from "@/graphql/__generated__/graphql";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";

export interface ContentFilters {
  search: string;
  type: ContentType | null;
  status: PublicationStatus | null;
  visibility: Visibility | null;
}

const CONTENT_TYPES: readonly ContentType[] = ["VIDEO", "ARTICLE", "IMAGE", "PODCAST"];
const STATUSES: readonly PublicationStatus[] = ["DRAFT", "PUBLISHED"];
const VISIBILITIES: readonly Visibility[] = ["PUBLIC", "UNLISTED", "PRIVATE"];

function pick<T extends string>(value: string | null, allowed: readonly T[]): T | null {
  return allowed.includes(value as T) ? (value as T) : null;
}

export function parseContentFilters(params: URLSearchParams): ContentFilters {
  return {
    search: params.get("q") ?? "",
    type: pick(params.get("type"), CONTENT_TYPES),
    status: pick(params.get("status"), STATUSES),
    visibility: pick(params.get("visibility"), VISIBILITIES),
  };
}

export function toFilterVariables(filters: ContentFilters): ContentFilter | null {
  const filter: ContentFilter = {};
  const search = filters.search.trim();
  if (search) filter.search = search;
  if (filters.type) filter.type = filters.type;
  if (filters.status) filter.status = filters.status;
  if (filters.visibility) filter.visibility = filters.visibility;
  return Object.keys(filter).length > 0 ? filter : null;
}

const PARAM_KEYS: Record<keyof ContentFilters, string> = {
  search: "q",
  type: "type",
  status: "status",
  visibility: "visibility",
};

export const SEARCH_DEBOUNCE_MS = 250;

/**
 * Filters live in the URL so that they survive reloads, can be shared, and
 * reset naturally when the workspace changes. Updates use the History API,
 * which Next.js keeps in sync with `useSearchParams` without a server round trip.
 *
 * The search box is backed by a local draft so typing stays responsive. The
 * draft is written to the URL once it settles, and this hook is its only
 * owner, so clearing filters resets the draft and the URL together.
 */
export function useContentFilters() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const filters = useMemo(
    () => parseContentFilters(new URLSearchParams(searchParams)),
    [searchParams],
  );

  const setFilters = useCallback(
    (patch: Partial<ContentFilters>) => {
      const next = new URLSearchParams(window.location.search);
      for (const [key, value] of Object.entries(patch) as [keyof ContentFilters, string | null][]) {
        if (value) next.set(PARAM_KEYS[key], value);
        else next.delete(PARAM_KEYS[key]);
      }
      const query = next.toString();
      window.history.replaceState(null, "", query ? `${pathname}?${query}` : pathname);
    },
    [pathname],
  );

  const [searchDraft, setSearchDraft] = useState(filters.search);
  const settledSearch = useDebouncedValue(searchDraft, SEARCH_DEBOUNCE_MS);

  useEffect(() => {
    // Only write a value the user has stopped typing, never a stale one.
    if (settledSearch !== searchDraft) return;
    const current = new URLSearchParams(window.location.search).get(PARAM_KEYS.search) ?? "";
    if (settledSearch !== current) setFilters({ search: settledSearch });
  }, [settledSearch, searchDraft, setFilters]);

  const clearFilters = useCallback(() => {
    setSearchDraft("");
    setFilters({ search: "", type: null, status: null, visibility: null });
  }, [setFilters]);

  const activeCount =
    (searchDraft.trim() ? 1 : 0) +
    [filters.type, filters.status, filters.visibility].filter(Boolean).length;

  return {
    filters,
    searchDraft,
    setSearchDraft,
    setFilters,
    clearFilters,
    activeCount,
    queryString: searchParams.toString(),
  };
}
