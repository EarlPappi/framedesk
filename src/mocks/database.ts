import type { ContentRecord, ProcessingStatus, Role, WorkspaceRecord } from "./model";
import { createSeedContent, SEED_ROLES, SEED_WORKSPACES } from "./seed";

export interface Clock {
  now(): number;
}

export const systemClock: Clock = { now: () => Date.now() };

export interface ProcessingSnapshot {
  status: ProcessingStatus;
  progress: number;
}

export type PublicationOperation = "publish" | "unpublish";

interface IdempotencyRecord {
  operation: PublicationOperation;
  contentId: string;
}

/**
 * In-memory persistence for the mock server. Holds no request logic: rules
 * and authorisation live in the resolvers.
 */
export class MockDatabase {
  private workspaces: WorkspaceRecord[] = [];
  private content = new Map<string, ContentRecord>();
  private roles = new Map<string, Role>();
  private idempotencyKeys = new Map<string, IdempotencyRecord>();

  constructor(private readonly clock: Clock = systemClock) {
    this.reset();
  }

  reset(): void {
    const now = this.clock.now();
    this.workspaces = SEED_WORKSPACES.map((workspace) => ({ ...workspace }));
    this.content = new Map(createSeedContent(now).map((record) => [record.id, record]));
    this.roles = new Map(Object.entries(SEED_ROLES));
    this.idempotencyKeys.clear();
  }

  now(): number {
    return this.clock.now();
  }

  listWorkspaces(): WorkspaceRecord[] {
    return this.workspaces;
  }

  findWorkspace(id: string): WorkspaceRecord | undefined {
    return this.workspaces.find((workspace) => workspace.id === id);
  }

  getRole(workspaceId: string): Role {
    return this.roles.get(workspaceId) ?? "VIEWER";
  }

  setRole(workspaceId: string, role: Role): void {
    this.roles.set(workspaceId, role);
  }

  listContent(workspaceId: string): ContentRecord[] {
    return [...this.content.values()].filter((record) => record.workspaceId === workspaceId);
  }

  findContent(id: string): ContentRecord | undefined {
    return this.content.get(id);
  }

  updateContent(id: string, patch: Partial<ContentRecord>): ContentRecord {
    const current = this.content.get(id);
    if (!current) throw new Error(`Content ${id} does not exist`);
    const next = { ...current, ...patch };
    this.content.set(id, next);
    return next;
  }

  /**
   * Resolves the processing state at the current server time. A running job
   * past its duration is persisted as ready, as a real pipeline would do.
   */
  getProcessing(id: string): ProcessingSnapshot {
    const record = this.content.get(id);
    if (!record) throw new Error(`Content ${id} does not exist`);
    const job = record.processing;

    switch (job.kind) {
      case "ready":
        return { status: "READY", progress: 100 };
      case "failed":
        return { status: "FAILED", progress: 0 };
      case "queued":
        return { status: "QUEUED", progress: 0 };
      case "running": {
        const elapsed = this.clock.now() - job.startedAt;
        if (elapsed >= job.durationMs) {
          this.updateContent(id, { processing: { kind: "ready" } });
          return { status: "READY", progress: 100 };
        }
        const progress = Math.max(0, Math.min(99, Math.floor((elapsed / job.durationMs) * 100)));
        return { status: "PROCESSING", progress };
      }
    }
  }

  findIdempotencyRecord(key: string): IdempotencyRecord | undefined {
    return this.idempotencyKeys.get(key);
  }

  saveIdempotencyRecord(key: string, record: IdempotencyRecord): void {
    this.idempotencyKeys.set(key, record);
  }
}
