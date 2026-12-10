import Link from "next/link";
import type { ContentListItemFragment } from "@/graphql/__generated__/graphql";
import { cn } from "@/lib/cn";
import { ContentThumbnail } from "../components/content-thumbnail";
import {
  ProcessingIndicator,
  PublicationBadge,
  VisibilityLabel,
} from "../components/status-badges";
import {
  CONTENT_TYPE_LABELS,
  formatDuration,
  formatRelativeDate,
  formatDateTime,
} from "../presentation";

interface ContentListProps {
  items: ContentListItemFragment[];
  hrefFor: (id: string) => string;
  selectedId: string | null;
}

function Meta({ item }: { item: ContentListItemFragment }) {
  const duration = formatDuration(item.durationSeconds);
  return (
    <span className="text-muted-foreground text-xs">
      {CONTENT_TYPE_LABELS[item.type]}
      {duration && <span className="tabular-nums"> · {duration}</span>}
    </span>
  );
}

/**
 * Each row's title is a real link stretched across the row, so rows are
 * reachable with Tab and open with Enter while the table stays semantic.
 */
export function ContentTable({ items, hrefFor, selectedId }: ContentListProps) {
  return (
    <div className="border-border bg-surface hidden overflow-hidden rounded-xl border shadow-xs md:block">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Content in this workspace</caption>
        <thead className="border-border bg-surface-muted/60 text-muted-foreground border-b text-xs">
          <tr>
            <th scope="col" className="h-10 px-4 font-medium">
              Title
            </th>
            <th scope="col" className="w-32 px-3 font-medium">
              Status
            </th>
            <th scope="col" className="w-32 px-3 font-medium">
              Visibility
            </th>
            <th scope="col" className="w-40 px-3 font-medium">
              Processing
            </th>
            <th scope="col" className="w-32 px-4 font-medium">
              Updated
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr
              key={item.id}
              className={cn(
                "group border-border hover:bg-surface-hover/60 relative border-b transition-colors last:border-0",
                "focus-within:bg-surface-hover/60",
                selectedId === item.id && "bg-accent-soft/40 hover:bg-accent-soft/50",
              )}
            >
              <td className="px-4 py-3">
                <div className="flex items-center gap-3.5">
                  <ContentThumbnail url={item.thumbnailUrl} type={item.type} className="w-[72px]" />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <Link
                      href={hrefFor(item.id)}
                      scroll={false}
                      aria-current={selectedId === item.id ? "page" : undefined}
                      className="text-foreground focus-visible:after:ring-ring truncate font-medium outline-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:ring-2 focus-visible:after:ring-inset"
                    >
                      {item.title}
                    </Link>
                    <Meta item={item} />
                  </div>
                </div>
              </td>
              <td className="px-3">
                <PublicationBadge status={item.status} />
              </td>
              <td className="px-3">
                <VisibilityLabel visibility={item.visibility} />
              </td>
              <td className="px-3">
                <ProcessingIndicator processing={item.processing} />
              </td>
              <td className="text-muted-foreground px-4 text-[13px] whitespace-nowrap">
                <time dateTime={item.updatedAt} title={formatDateTime(item.updatedAt)}>
                  {formatRelativeDate(item.updatedAt)}
                </time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ContentCardList({ items, hrefFor, selectedId }: ContentListProps) {
  return (
    <ul className="flex flex-col gap-2 md:hidden" aria-label="Content in this workspace">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={hrefFor(item.id)}
            scroll={false}
            aria-current={selectedId === item.id ? "page" : undefined}
            className={cn(
              "border-border bg-surface hover:bg-surface-hover/60 flex gap-3 rounded-xl border p-3 shadow-xs transition-colors",
              selectedId === item.id && "border-accent/40",
            )}
          >
            <ContentThumbnail url={item.thumbnailUrl} type={item.type} className="w-24" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="line-clamp-2 text-sm leading-snug font-medium">{item.title}</span>
              <Meta item={item} />
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <PublicationBadge status={item.status} />
                {item.processing.status !== "READY" && (
                  <ProcessingIndicator processing={item.processing} />
                )}
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
