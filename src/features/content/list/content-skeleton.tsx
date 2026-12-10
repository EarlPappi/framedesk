import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [72, 54, 64, 48, 60, 68];

/** Mirrors the table and card layouts so content appears without layout shift. */
export function ContentListSkeleton() {
  return (
    <div role="status" aria-label="Loading content">
      <div className="border-border bg-surface hidden overflow-hidden rounded-xl border md:block">
        <div className="border-border bg-surface-muted/60 flex h-10 items-center gap-6 border-b px-4">
          <Skeleton className="h-2.5 w-16" />
          <Skeleton className="ml-auto h-2.5 w-14" />
          <Skeleton className="h-2.5 w-16" />
          <Skeleton className="h-2.5 w-20" />
          <Skeleton className="h-2.5 w-14" />
        </div>
        {ROWS.map((width, index) => (
          <div
            key={index}
            className="border-border flex h-[68px] items-center gap-4 border-b px-4 last:border-0"
          >
            <Skeleton className="h-10 w-[72px] rounded-md" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3 rounded" style={{ width: `${width}%` }} />
              <Skeleton className="h-2.5 w-24 rounded" />
            </div>
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-16" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2 md:hidden">
        {ROWS.slice(0, 4).map((width, index) => (
          <div key={index} className="border-border bg-surface flex gap-3 rounded-xl border p-3">
            <Skeleton className="h-14 w-24 rounded-md" />
            <div className="flex flex-1 flex-col gap-2 pt-1">
              <Skeleton className="h-3 rounded" style={{ width: `${width + 20}%` }} />
              <Skeleton className="h-2.5 w-20 rounded" />
              <Skeleton className="mt-1 h-5 w-16 rounded-full" />
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only">Loading content…</span>
    </div>
  );
}
