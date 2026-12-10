import { graphql } from "@/graphql/__generated__";

export const WorkspacePermissionsQuery = graphql(`
  query WorkspacePermissions($workspaceId: ID!) {
    workspacePermissions(workspaceId: $workspaceId) {
      workspaceId
      role
      canEditMetadata
      canPublish
      canUnpublish
    }
  }
`);
