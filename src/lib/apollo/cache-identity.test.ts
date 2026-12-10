import { describe, expect, it } from "vitest";
import { WorkspaceContentQuery } from "@/features/content/operations";
import type { WorkspaceContentQuery as WorkspaceContentResult } from "@/graphql/__generated__/graphql";
import { createCache } from "./create-client";

type Item = WorkspaceContentResult["workspaceContent"][number];

function item(workspaceId: string, title: string): Item {
  return {
    __typename: "Content",
    id: "cnt_shared",
    workspaceId,
    title,
    thumbnailUrl: null,
    type: "VIDEO",
    status: "DRAFT",
    visibility: "PRIVATE",
    durationSeconds: 60,
    updatedAt: "2026-12-10T09:00:00.000Z",
    processing: { __typename: "Processing", status: "READY", progress: 100 },
  };
}

describe("content cache identity", () => {
  it("keeps items from different workspaces apart even when their ids collide", () => {
    const cache = createCache();
    const write = (workspaceId: string, title: string) =>
      cache.writeQuery({
        query: WorkspaceContentQuery,
        variables: { workspaceId, filter: null },
        data: { workspaceContent: [item(workspaceId, title)] },
      });

    write("ws_a", "Workspace A item");
    write("ws_b", "Workspace B item");

    const read = (workspaceId: string) =>
      cache.readQuery({ query: WorkspaceContentQuery, variables: { workspaceId, filter: null } })
        ?.workspaceContent[0]?.title;

    expect(read("ws_a")).toBe("Workspace A item");
    expect(read("ws_b")).toBe("Workspace B item");
    expect(cache.identify(item("ws_a", ""))).not.toBe(cache.identify(item("ws_b", "")));
  });
});
