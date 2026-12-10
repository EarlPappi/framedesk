import { describe, expect, it } from "vitest";
import { ErrorCode } from "@/graphql/error-codes";
import { CONTENT_IDS, WORKSPACE_IDS } from "./seed";
import { MockGraphQLServer, type GraphQLRequestBody } from "./server";

function createClock(start = Date.parse("2026-12-10T09:00:00.000Z")) {
  let now = start;
  return { now: () => now, advance: (ms: number) => (now += ms) };
}

function createServer() {
  const clock = createClock();
  const server = new MockGraphQLServer({ clock, settings: { latencyMs: 0 }, hangMs: 0 });
  return { server, clock };
}

const PUBLISH = /* GraphQL */ `
  mutation Publish($input: PublicationInput!) {
    publishContent(input: $input) {
      id
      status
    }
  }
`;

const CONTENT = /* GraphQL */ `
  query Content($workspaceId: ID!, $id: ID!) {
    content(workspaceId: $workspaceId, id: $id) {
      id
      status
      processing {
        status
        progress
      }
    }
  }
`;

async function run(server: MockGraphQLServer, request: GraphQLRequestBody) {
  const response = await server.handle(request);
  return response.body as {
    data?: Record<string, Record<string, unknown> | null> | null;
    errors?: { message: string; extensions?: { code?: string } }[];
  };
}

function publish(server: MockGraphQLServer, id: string, idempotencyKey: string) {
  return run(server, {
    query: PUBLISH,
    variables: { input: { workspaceId: WORKSPACE_IDS.northwind, id, idempotencyKey } },
  });
}

describe("MockGraphQLServer", () => {
  it("rejects publishing when the role lacks the capability", async () => {
    const { server } = createServer();
    server.setRole(WORKSPACE_IDS.northwind, "EDITOR");

    const result = await publish(server, CONTENT_IDS.lookbook, "key-1");

    expect(result.errors?.[0]?.extensions?.code).toBe(ErrorCode.Forbidden);
    expect(server.db.findContent(CONTENT_IDS.lookbook)?.status).toBe("DRAFT");
  });

  it("applies a publish once when the same idempotency key is replayed", async () => {
    const { server } = createServer();

    const first = await publish(server, CONTENT_IDS.lookbook, "key-1");
    const replay = await publish(server, CONTENT_IDS.lookbook, "key-1");
    const fresh = await publish(server, CONTENT_IDS.lookbook, "key-2");

    expect(first.data?.publishContent?.status).toBe("PUBLISHED");
    expect(replay.errors).toBeUndefined();
    expect(replay.data?.publishContent?.status).toBe("PUBLISHED");
    expect(fresh.errors?.[0]?.extensions?.code).toBe(ErrorCode.InvalidState);
  });

  it("refuses to publish content that is still processing", async () => {
    const { server } = createServer();

    const result = await publish(server, CONTENT_IDS.interviewRawCut, "key-1");

    expect(result.errors?.[0]?.extensions?.code).toBe(ErrorCode.ContentNotReady);
  });

  it("advances processing with the server clock", async () => {
    const { server, clock } = createServer();
    const variables = { workspaceId: WORKSPACE_IDS.northwind, id: CONTENT_IDS.timelapse };

    const before = await run(server, { query: CONTENT, variables });
    clock.advance(60_000);
    const after = await run(server, { query: CONTENT, variables });

    expect(before.data?.content?.processing).toEqual({ status: "PROCESSING", progress: 22 });
    expect(after.data?.content?.processing).toEqual({ status: "READY", progress: 100 });
  });

  it("does not expose content through another workspace", async () => {
    const { server } = createServer();

    const result = await run(server, {
      query: CONTENT,
      variables: { workspaceId: WORKSPACE_IDS.harbor, id: CONTENT_IDS.lookbook },
    });

    expect(result.data?.content).toBeNull();
    expect(result.errors?.[0]?.extensions?.code).toBe(ErrorCode.NotFound);
  });

  it("commits a timed-out publish and disarms the scenario", async () => {
    const { server } = createServer();
    server.updateSettings({ publishTimeout: "commit" });

    await publish(server, CONTENT_IDS.lookbook, "key-1");

    expect(server.db.findContent(CONTENT_IDS.lookbook)?.status).toBe("PUBLISHED");
    expect(server.getSnapshot().settings.publishTimeout).toBe("off");
  });
});
