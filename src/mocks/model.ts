export type Role = "OWNER" | "EDITOR" | "VIEWER";
export type ContentType = "VIDEO" | "ARTICLE" | "IMAGE" | "PODCAST";
export type PublicationStatus = "DRAFT" | "PUBLISHED";
export type Visibility = "PUBLIC" | "UNLISTED" | "PRIVATE";
export type ProcessingStatus = "QUEUED" | "PROCESSING" | "READY" | "FAILED";

export interface WorkspaceRecord {
  id: string;
  name: string;
  slug: string;
}

/**
 * Processing is stored as a job description rather than a snapshot so that
 * progress advances with the server clock between requests.
 */
export type ProcessingJob =
  | { kind: "ready" }
  | { kind: "failed" }
  | { kind: "queued" }
  | { kind: "running"; startedAt: number; durationMs: number };

export interface ContentRecord {
  id: string;
  workspaceId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  type: ContentType;
  status: PublicationStatus;
  visibility: Visibility;
  processing: ProcessingJob;
  durationSeconds: number | null;
  tags: string[];
  author: string;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  version: number;
}

export interface Capabilities {
  canEditMetadata: boolean;
  canPublish: boolean;
  canUnpublish: boolean;
}

export const ROLE_CAPABILITIES: Record<Role, Capabilities> = {
  OWNER: { canEditMetadata: true, canPublish: true, canUnpublish: true },
  EDITOR: { canEditMetadata: true, canPublish: false, canUnpublish: false },
  VIEWER: { canEditMetadata: false, canPublish: false, canUnpublish: false },
};
