"use client";

import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import type { ContentType, PublicationStatus, Visibility } from "@/graphql/__generated__/graphql";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { CONTENT_TYPE_LABELS, PUBLICATION_STATUS, VISIBILITY } from "../presentation";
import type { ContentFilters } from "../use-content-filters";

interface ContentToolbarProps {
  filters: ContentFilters;
  activeCount: number;
  onChange: (patch: Partial<ContentFilters>) => void;
  onClear: () => void;
}

export const SEARCH_DEBOUNCE_MS = 250;

function SearchInput({
  initialValue,
  onSearch,
}: {
  initialValue: string;
  onSearch: (value: string) => void;
}) {
  const [draft, setDraft] = useState(initialValue);
  const debounced = useDebouncedValue(draft, SEARCH_DEBOUNCE_MS);
  const onSearchRef = useRef(onSearch);
  useEffect(() => {
    onSearchRef.current = onSearch;
  });
  useEffect(() => {
    onSearchRef.current(debounced);
  }, [debounced]);

  return (
    <div className="relative min-w-0 flex-1 sm:max-w-xs">
      <Search
        aria-hidden="true"
        className="text-subtle-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
      />
      <Input
        type="search"
        aria-label="Search content"
        placeholder="Search titles, tags, authors…"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        className="pl-9"
      />
    </div>
  );
}

export function ContentToolbar({ filters, activeCount, onChange, onClear }: ContentToolbarProps) {
  // Remounting the search input is how an external reset clears its draft.
  const [searchKey, setSearchKey] = useState(0);

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      <SearchInput
        key={searchKey}
        initialValue={filters.search}
        onSearch={(search) => onChange({ search })}
      />
      <div className="grid grid-cols-3 gap-2 sm:flex">
        <Select
          aria-label="Filter by type"
          value={filters.type ?? ""}
          onChange={(event) =>
            onChange({ type: (event.target.value || null) as ContentType | null })
          }
          className="sm:w-28"
        >
          <option value="">Type</option>
          {Object.entries(CONTENT_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Filter by status"
          value={filters.status ?? ""}
          onChange={(event) =>
            onChange({ status: (event.target.value || null) as PublicationStatus | null })
          }
          className="sm:w-32"
        >
          <option value="">Status</option>
          {Object.entries(PUBLICATION_STATUS).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Filter by visibility"
          value={filters.visibility ?? ""}
          onChange={(event) =>
            onChange({ visibility: (event.target.value || null) as Visibility | null })
          }
          className="sm:w-32"
        >
          <option value="">Visibility</option>
          {Object.entries(VISIBILITY).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </div>
      {activeCount > 0 && (
        <Button
          variant="ghost"
          size="sm"
          className="self-start sm:self-auto"
          onClick={() => {
            onClear();
            setSearchKey((key) => key + 1);
          }}
        >
          <X />
          Clear filters
        </Button>
      )}
    </div>
  );
}
