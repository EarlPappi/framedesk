import { describe, expect, it } from "vitest";
import type { WorkspacePermissions } from "@/features/permissions/roles";
import { getPublicationAvailability } from "./publication-rules";

const owner: WorkspacePermissions = {
  __typename: "WorkspacePermissions",
  workspaceId: "ws",
  role: "OWNER",
  canEditMetadata: true,
  canPublish: true,
  canUnpublish: true,
};
const editor: WorkspacePermissions = {
  ...owner,
  role: "EDITOR",
  canPublish: false,
  canUnpublish: false,
};
const ready = { __typename: "Processing" as const, status: "READY" as const, progress: 100 };

describe("getPublicationAvailability", () => {
  it("fails closed while permissions are unknown", () => {
    expect(getPublicationAvailability({ status: "DRAFT", processing: ready }, null)).toMatchObject({
      allowed: false,
    });
  });

  it("allows an owner to publish ready drafts and unpublish published content", () => {
    expect(getPublicationAvailability({ status: "DRAFT", processing: ready }, owner)).toEqual({
      operation: "publish",
      allowed: true,
      reason: null,
    });
    expect(
      getPublicationAvailability({ status: "PUBLISHED", processing: ready }, owner),
    ).toMatchObject({
      operation: "unpublish",
      allowed: true,
    });
  });

  it("explains role restrictions", () => {
    expect(
      getPublicationAvailability({ status: "PUBLISHED", processing: ready }, editor),
    ).toMatchObject({
      allowed: false,
      reason:
        "Only workspace owners can unpublish content. Ask a workspace owner if you need access.",
    });
  });

  it("blocks publishing until processing succeeds", () => {
    const processing = { ...ready, status: "PROCESSING" as const, progress: 42 };
    const failed = { ...ready, status: "FAILED" as const, progress: 0 };
    expect(getPublicationAvailability({ status: "DRAFT", processing }, owner).reason).toBe(
      "Processing 42%. Publishing unlocks when it's ready.",
    );
    expect(getPublicationAvailability({ status: "DRAFT", processing: failed }, owner).allowed).toBe(
      false,
    );
  });
});
