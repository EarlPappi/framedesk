import { Eye, EyeOff, Link2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type {
  ContentListItemFragment,
  PublicationStatus,
  Visibility,
} from "@/graphql/__generated__/graphql";
import { cn } from "@/lib/cn";
import { PROCESSING_STATUS, PUBLICATION_STATUS, VISIBILITY } from "../presentation";

export function PublicationBadge({ status }: { status: PublicationStatus }) {
  const { label, tone } = PUBLICATION_STATUS[status];
  return (
    <Badge tone={tone} dot>
      {label}
    </Badge>
  );
}

const VISIBILITY_ICONS = { PUBLIC: Eye, UNLISTED: Link2, PRIVATE: EyeOff } as const;

export function VisibilityLabel({
  visibility,
  className,
}: {
  visibility: Visibility;
  className?: string;
}) {
  const Icon = VISIBILITY_ICONS[visibility];
  return (
    <span
      className={cn(
        "text-muted-foreground inline-flex items-center gap-1.5 text-[13px]",
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {VISIBILITY[visibility].label}
    </span>
  );
}

export function ProcessingIndicator({
  processing,
}: {
  processing: ContentListItemFragment["processing"];
}) {
  if (processing.status === "PROCESSING") {
    return (
      <div className="flex min-w-28 items-center gap-2">
        <div
          role="progressbar"
          aria-label="Processing"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={processing.progress}
          className="bg-info-soft h-1.5 flex-1 overflow-hidden rounded-full"
        >
          <div
            className="bg-info-foreground h-full rounded-full transition-[width] duration-700"
            style={{ width: `${processing.progress}%` }}
          />
        </div>
        <span className="text-muted-foreground w-8 text-right text-xs tabular-nums">
          {processing.progress}%
        </span>
      </div>
    );
  }
  const { label, tone } = PROCESSING_STATUS[processing.status];
  if (processing.status === "READY") {
    return <span className="text-muted-foreground text-[13px]">{label}</span>;
  }
  return <Badge tone={tone}>{label}</Badge>;
}
