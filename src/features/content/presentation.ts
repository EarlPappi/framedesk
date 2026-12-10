import type { BadgeTone } from "@/components/ui/badge";
import type {
  ContentType,
  ProcessingStatus,
  PublicationStatus,
  Visibility,
} from "@/graphql/__generated__/graphql";

export const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  VIDEO: "Video",
  ARTICLE: "Article",
  IMAGE: "Image",
  PODCAST: "Podcast",
};

export const PUBLICATION_STATUS: Record<PublicationStatus, { label: string; tone: BadgeTone }> = {
  DRAFT: { label: "Draft", tone: "neutral" },
  PUBLISHED: { label: "Published", tone: "success" },
};

export const VISIBILITY: Record<Visibility, { label: string; description: string }> = {
  PUBLIC: { label: "Public", description: "Anyone can find and view it." },
  UNLISTED: { label: "Unlisted", description: "Only people with the link can view it." },
  PRIVATE: { label: "Private", description: "Only workspace members can view it." },
};

export const PROCESSING_STATUS: Record<ProcessingStatus, { label: string; tone: BadgeTone }> = {
  QUEUED: { label: "Queued", tone: "neutral" },
  PROCESSING: { label: "Processing", tone: "info" },
  READY: { label: "Ready", tone: "success" },
  FAILED: { label: "Failed", tone: "danger" },
};

export function formatDuration(totalSeconds: number | null): string | null {
  if (totalSeconds === null) return null;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`
    : `${minutes}:${seconds}`;
}

const dateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
});
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const relativeFormat = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso));
}

/** Relative for the last week, absolute beyond that. */
export function formatRelativeDate(iso: string, now: number = Date.now()): string {
  const diffSeconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const abs = Math.abs(diffSeconds);
  if (abs < 60) return "Just now";
  if (abs < 3600) return relativeFormat.format(Math.round(diffSeconds / 60), "minute");
  if (abs < 86_400) return relativeFormat.format(Math.round(diffSeconds / 3600), "hour");
  if (abs < 7 * 86_400) return relativeFormat.format(Math.round(diffSeconds / 86_400), "day");
  return dateFormat.format(new Date(iso));
}
