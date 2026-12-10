import type { Role, WorkspacePermissionsQuery } from "@/graphql/__generated__/graphql";

export type WorkspacePermissions = WorkspacePermissionsQuery["workspacePermissions"];

export const ROLE_LABELS: Record<Role, string> = {
  OWNER: "Owner",
  EDITOR: "Editor",
  VIEWER: "Viewer",
};

export const ROLE_SUMMARIES: Record<Role, string> = {
  OWNER: "Can edit, publish and unpublish content.",
  EDITOR: "Can edit metadata. Publishing requires an owner.",
  VIEWER: "Can view content only.",
};
