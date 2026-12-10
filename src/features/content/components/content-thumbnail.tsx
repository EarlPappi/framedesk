import { FileText, Image as ImageIcon, Mic, Video, type LucideIcon } from "lucide-react";
import Image from "next/image";
import type { ContentType } from "@/graphql/__generated__/graphql";
import { cn } from "@/lib/cn";

export const CONTENT_TYPE_ICONS: Record<ContentType, LucideIcon> = {
  VIDEO: Video,
  ARTICLE: FileText,
  IMAGE: ImageIcon,
  PODCAST: Mic,
};

interface ContentThumbnailProps {
  url: string | null;
  type: ContentType;
  className?: string;
  sizes?: string;
}

/** Falls back to a typed placeholder when the thumbnail is unavailable. */
export function ContentThumbnail({ url, type, className, sizes = "96px" }: ContentThumbnailProps) {
  const Icon = CONTENT_TYPE_ICONS[type];
  return (
    <div
      className={cn(
        "bg-surface-muted ring-border relative aspect-video shrink-0 overflow-hidden rounded-md ring-1 ring-inset",
        className,
      )}
    >
      {url ? (
        <Image src={url} alt="" fill unoptimized sizes={sizes} className="object-cover" />
      ) : (
        <div className="text-subtle-foreground flex size-full items-center justify-center">
          <Icon aria-hidden="true" className="size-1/3 max-h-8 max-w-8" />
        </div>
      )}
    </div>
  );
}
