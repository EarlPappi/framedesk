import { GraphQLError } from "graphql";
import { ErrorCode } from "@/graphql/error-codes";
import type { MockDatabase, PublicationOperation } from "./database";
import {
  ROLE_CAPABILITIES,
  type Capabilities,
  type ContentRecord,
  type ContentType,
  type PublicationStatus,
  type Visibility,
} from "./model";

export interface ResolverContext {
  db: MockDatabase;
  /** Simulates a failing thumbnail service for video content. */
  thumbnailServiceDown: boolean;
}

interface ContentFilterInput {
  search?: string | null;
  type?: ContentType | null;
  status?: PublicationStatus | null;
  visibility?: Visibility | null;
}

interface UpdateContentMetadataInput {
  workspaceId: string;
  id: string;
  expectedVersion: number;
  title: string;
  description: string;
  visibility: Visibility;
  tags: string[];
}

interface PublicationInput {
  workspaceId: string;
  id: string;
  idempotencyKey: string;
}

const LIMITS = {
  titleMaxLength: 120,
  descriptionMaxLength: 2000,
  maxTags: 10,
  tagMaxLength: 32,
} as const;

function fail(code: ErrorCode, message: string, extensions: Record<string, unknown> = {}): never {
  throw new GraphQLError(message, { extensions: { code, ...extensions } });
}

function requireWorkspace(db: MockDatabase, workspaceId: string): void {
  if (!db.findWorkspace(workspaceId)) {
    fail(ErrorCode.NotFound, "Workspace not found.");
  }
}

/** Content is only reachable through the workspace it belongs to. */
function requireContent(db: MockDatabase, workspaceId: string, id: string): ContentRecord {
  requireWorkspace(db, workspaceId);
  const record = db.findContent(id);
  if (!record || record.workspaceId !== workspaceId) {
    fail(ErrorCode.NotFound, "Content not found in this workspace.");
  }
  return record;
}

function requireCapability(
  db: MockDatabase,
  workspaceId: string,
  capability: keyof Capabilities,
): void {
  const role = db.getRole(workspaceId);
  if (!ROLE_CAPABILITIES[role][capability]) {
    fail(ErrorCode.Forbidden, "You do not have permission to perform this action.", {
      role,
      capability,
    });
  }
}

function matchesFilter(record: ContentRecord, filter: ContentFilterInput | null | undefined) {
  if (!filter) return true;
  if (filter.type && record.type !== filter.type) return false;
  if (filter.status && record.status !== filter.status) return false;
  if (filter.visibility && record.visibility !== filter.visibility) return false;
  const search = filter.search?.trim().toLowerCase();
  if (search) {
    const haystack = [record.title, record.description, record.author, ...record.tags]
      .join(" ")
      .toLowerCase();
    if (!haystack.includes(search)) return false;
  }
  return true;
}

function validateMetadata(input: UpdateContentMetadataInput) {
  const title = input.title.trim();
  const description = input.description.trim();
  const tags = [...new Set(input.tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean))];
  const fieldErrors: Record<string, string> = {};

  if (!title) fieldErrors.title = "Title is required.";
  else if (title.length > LIMITS.titleMaxLength)
    fieldErrors.title = `Title must be ${LIMITS.titleMaxLength} characters or fewer.`;
  if (description.length > LIMITS.descriptionMaxLength)
    fieldErrors.description = `Description must be ${LIMITS.descriptionMaxLength} characters or fewer.`;
  if (tags.length > LIMITS.maxTags) fieldErrors.tags = `Use ${LIMITS.maxTags} tags or fewer.`;
  else if (tags.some((tag) => tag.length > LIMITS.tagMaxLength))
    fieldErrors.tags = `Tags must be ${LIMITS.tagMaxLength} characters or fewer.`;

  if (Object.keys(fieldErrors).length > 0) {
    fail(ErrorCode.BadUserInput, "Some fields are invalid.", { fieldErrors });
  }
  return { title, description, tags };
}

/**
 * Applies publish or unpublish with idempotency: a replayed key returns the
 * current state without applying the transition a second time.
 */
function changePublication(
  db: MockDatabase,
  input: PublicationInput,
  operation: PublicationOperation,
): ContentRecord {
  const record = requireContent(db, input.workspaceId, input.id);
  requireCapability(db, input.workspaceId, operation === "publish" ? "canPublish" : "canUnpublish");

  const previous = db.findIdempotencyRecord(input.idempotencyKey);
  if (previous) {
    if (previous.operation !== operation || previous.contentId !== record.id) {
      fail(ErrorCode.BadUserInput, "Idempotency key was already used for a different request.");
    }
    return record;
  }

  const timestamp = new Date(db.now()).toISOString();
  let updated: ContentRecord;

  if (operation === "publish") {
    if (record.status === "PUBLISHED") {
      fail(ErrorCode.InvalidState, "Content is already published.");
    }
    const processing = db.getProcessing(record.id);
    if (processing.status !== "READY") {
      fail(ErrorCode.ContentNotReady, "Content cannot be published until processing completes.", {
        processingStatus: processing.status,
        progress: processing.progress,
      });
    }
    updated = db.updateContent(record.id, {
      status: "PUBLISHED",
      publishedAt: timestamp,
      updatedAt: timestamp,
    });
  } else {
    if (record.status !== "PUBLISHED") {
      fail(ErrorCode.InvalidState, "Content is not published.");
    }
    updated = db.updateContent(record.id, {
      status: "DRAFT",
      publishedAt: null,
      updatedAt: timestamp,
    });
  }

  db.saveIdempotencyRecord(input.idempotencyKey, { operation, contentId: record.id });
  return updated;
}

export const resolvers = {
  Query: {
    workspaces: (_: unknown, __: unknown, { db }: ResolverContext) => db.listWorkspaces(),

    workspacePermissions: (
      _: unknown,
      { workspaceId }: { workspaceId: string },
      { db }: ResolverContext,
    ) => {
      requireWorkspace(db, workspaceId);
      const role = db.getRole(workspaceId);
      return { workspaceId, role, ...ROLE_CAPABILITIES[role] };
    },

    workspaceContent: (
      _: unknown,
      { workspaceId, filter }: { workspaceId: string; filter?: ContentFilterInput | null },
      { db }: ResolverContext,
    ) => {
      requireWorkspace(db, workspaceId);
      return db
        .listContent(workspaceId)
        .filter((record) => matchesFilter(record, filter))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id));
    },

    content: (
      _: unknown,
      { workspaceId, id }: { workspaceId: string; id: string },
      { db }: ResolverContext,
    ) => requireContent(db, workspaceId, id),
  },

  Mutation: {
    updateContentMetadata: (
      _: unknown,
      { input }: { input: UpdateContentMetadataInput },
      { db }: ResolverContext,
    ) => {
      const record = requireContent(db, input.workspaceId, input.id);
      requireCapability(db, input.workspaceId, "canEditMetadata");
      const values = validateMetadata(input);

      if (record.version !== input.expectedVersion) {
        fail(ErrorCode.VersionConflict, "This content was changed by someone else.", {
          currentVersion: record.version,
        });
      }

      return db.updateContent(record.id, {
        ...values,
        visibility: input.visibility,
        version: record.version + 1,
        updatedAt: new Date(db.now()).toISOString(),
      });
    },

    publishContent: (_: unknown, { input }: { input: PublicationInput }, { db }: ResolverContext) =>
      changePublication(db, input, "publish"),

    unpublishContent: (
      _: unknown,
      { input }: { input: PublicationInput },
      { db }: ResolverContext,
    ) => changePublication(db, input, "unpublish"),
  },

  Workspace: {
    contentCount: (workspace: { id: string }, _: unknown, { db }: ResolverContext) =>
      db.listContent(workspace.id).length,
  },

  Content: {
    processing: (record: ContentRecord, _: unknown, { db }: ResolverContext) =>
      db.getProcessing(record.id),

    thumbnailUrl: (
      record: ContentRecord,
      _: unknown,
      { thumbnailServiceDown }: ResolverContext,
    ) => {
      if (thumbnailServiceDown && record.type === "VIDEO") {
        fail(ErrorCode.ThumbnailUnavailable, "Thumbnail service is unavailable.");
      }
      return record.thumbnailUrl;
    },
  },
};
