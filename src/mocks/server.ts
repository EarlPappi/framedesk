import {
  buildSchema,
  execute,
  getOperationAST,
  GraphQLError,
  GraphQLObjectType,
  Kind,
  parse,
  validate,
  type DocumentNode,
  type GraphQLFieldResolver,
  type GraphQLSchema,
} from "graphql";
import { ErrorCode } from "@/graphql/error-codes";
import { typeDefs } from "@/graphql/schema";
import { MockDatabase, systemClock, type Clock } from "./database";
import type { Role } from "./model";
import { resolvers, type ResolverContext } from "./resolvers";

export interface GraphQLRequestBody {
  query: string;
  variables?: Record<string, unknown> | null;
  operationName?: string | null;
}

export interface MockResponse {
  status: number;
  body: Record<string, unknown>;
}

export type PublishTimeoutMode = "off" | "commit" | "drop";

export interface ScenarioSettings {
  /** Base latency applied to every request. */
  latencyMs: number;
  /** Extra delay applied to content requests for one workspace. */
  slowWorkspace: { workspaceId: string; delayMs: number } | null;
  /**
   * Armed for the next publish request only. `commit` applies the change and
   * then withholds the response; `drop` withholds the response without applying it.
   */
  publishTimeout: PublishTimeoutMode;
  /** Video thumbnails fail to resolve, producing partial responses. */
  thumbnailServiceDown: boolean;
  /** Content list requests fail with HTTP 503. */
  contentServiceDown: boolean;
}

export interface MockServerSnapshot {
  settings: ScenarioSettings;
  roles: Record<string, Role>;
}

export interface MockServerOptions {
  clock?: Clock;
  settings?: Partial<ScenarioSettings>;
  /** How long a withheld response is held before the server gives up. */
  hangMs?: number;
}

export const DEFAULT_SETTINGS: ScenarioSettings = {
  latencyMs: 350,
  slowWorkspace: null,
  publishTimeout: "off",
  thumbnailServiceDown: false,
  contentServiceDown: false,
};

/** Builds the executable schema by attaching resolvers to the SDL's object types. */
function createSchema(resolverMap: Record<string, Record<string, unknown>>): GraphQLSchema {
  const built = buildSchema(typeDefs);
  for (const [typeName, fieldResolvers] of Object.entries(resolverMap)) {
    const type = built.getType(typeName);
    if (!(type instanceof GraphQLObjectType)) throw new Error(`Unknown object type ${typeName}`);
    const fieldMap = type.getFields();
    for (const [fieldName, resolve] of Object.entries(fieldResolvers)) {
      const field = fieldMap[fieldName];
      if (!field) throw new Error(`Unknown field ${typeName}.${fieldName}`);
      field.resolve = resolve as GraphQLFieldResolver<unknown, ResolverContext>;
    }
  }
  return built;
}

const schema: GraphQLSchema = createSchema(resolvers);

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (ms <= 0 || signal?.aborted) return resolve();
    const timer = setTimeout(done, ms);
    signal?.addEventListener("abort", done, { once: true });
    function done() {
      clearTimeout(timer);
      signal?.removeEventListener("abort", done);
      resolve();
    }
  });
}

function rootFieldNames(document: DocumentNode, operationName?: string | null): string[] {
  const operation = getOperationAST(document, operationName ?? undefined);
  if (!operation) return [];
  return operation.selectionSet.selections.flatMap((selection) =>
    selection.kind === Kind.FIELD ? [selection.name.value] : [],
  );
}

function errorResponse(status: number, message: string, code: ErrorCode): MockResponse {
  return { status, body: { errors: [{ message, extensions: { code } }] } };
}

/**
 * A GraphQL server that runs in the browser (via MSW) or in Node (in tests).
 * It owns the data, enforces authorisation and injects the failure
 * scenarios used to demonstrate the client's behaviour.
 */
export class MockGraphQLServer {
  readonly db: MockDatabase;
  private settings: ScenarioSettings;
  private readonly initialSettings: ScenarioSettings;
  private readonly hangMs: number;
  private listeners = new Set<() => void>();
  private snapshot: MockServerSnapshot;

  constructor(options: MockServerOptions = {}) {
    this.db = new MockDatabase(options.clock ?? systemClock);
    this.initialSettings = { ...DEFAULT_SETTINGS, ...options.settings };
    this.settings = { ...this.initialSettings };
    this.hangMs = options.hangMs ?? 30_000;
    this.snapshot = this.createSnapshot();
  }

  async handle(request: GraphQLRequestBody, signal?: AbortSignal): Promise<MockResponse> {
    let document: DocumentNode;
    try {
      document = parse(request.query);
    } catch (error) {
      const message = error instanceof GraphQLError ? error.message : "Invalid query.";
      return { status: 400, body: { errors: [{ message }] } };
    }

    const validationErrors = validate(schema, document);
    if (validationErrors.length > 0) {
      return { status: 400, body: { errors: validationErrors.map((error) => error.toJSON()) } };
    }

    const fields = rootFieldNames(document, request.operationName);
    const settings = this.settings;

    await wait(settings.latencyMs + this.extraDelay(fields, request.variables), signal);
    if (signal?.aborted)
      return errorResponse(499, "Client closed request.", ErrorCode.InternalServerError);

    if (settings.contentServiceDown && fields.includes("workspaceContent")) {
      return errorResponse(
        503,
        "Content service is temporarily unavailable.",
        ErrorCode.InternalServerError,
      );
    }

    if (fields.includes("publishContent") && settings.publishTimeout !== "off") {
      const mode = settings.publishTimeout;
      this.updateSettings({ publishTimeout: "off" });
      const result = mode === "commit" ? await this.execute(document, request) : null;
      await wait(this.hangMs, signal);
      return result ?? errorResponse(504, "Gateway timeout.", ErrorCode.InternalServerError);
    }

    return this.execute(document, request);
  }

  private extraDelay(fields: string[], variables: GraphQLRequestBody["variables"]): number {
    const slow = this.settings.slowWorkspace;
    if (!slow || !fields.includes("workspaceContent")) return 0;
    return variables?.workspaceId === slow.workspaceId ? slow.delayMs : 0;
  }

  private async execute(
    document: DocumentNode,
    request: GraphQLRequestBody,
  ): Promise<MockResponse> {
    const contextValue: ResolverContext = {
      db: this.db,
      thumbnailServiceDown: this.settings.thumbnailServiceDown,
    };
    const result = await execute({
      schema,
      document,
      variableValues: request.variables ?? undefined,
      operationName: request.operationName ?? undefined,
      contextValue,
    });
    return { status: 200, body: JSON.parse(JSON.stringify(result)) };
  }

  // Scenario controls. These model out-of-band changes made on the backend,
  // such as an administrator changing a member's role.

  getSnapshot = (): MockServerSnapshot => this.snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  updateSettings(patch: Partial<ScenarioSettings>): void {
    this.settings = { ...this.settings, ...patch };
    this.emit();
  }

  setRole(workspaceId: string, role: Role): void {
    this.db.setRole(workspaceId, role);
    this.emit();
  }

  /** Simulates another user saving metadata, which invalidates open edits. */
  simulateConcurrentEdit(contentId: string): void {
    const record = this.db.findContent(contentId);
    if (!record) return;
    this.db.updateContent(contentId, {
      title: record.title.endsWith("(revised)") ? record.title : `${record.title} (revised)`,
      version: record.version + 1,
      updatedAt: new Date(this.db.now()).toISOString(),
    });
    this.emit();
  }

  reset(): void {
    this.db.reset();
    this.settings = { ...this.initialSettings };
    this.emit();
  }

  private createSnapshot(): MockServerSnapshot {
    const roles = Object.fromEntries(
      this.db.listWorkspaces().map((workspace) => [workspace.id, this.db.getRole(workspace.id)]),
    );
    return { settings: this.settings, roles };
  }

  private emit(): void {
    this.snapshot = this.createSnapshot();
    this.listeners.forEach((listener) => listener());
  }
}
