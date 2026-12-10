import { graphql } from "@/graphql/__generated__";

export const WorkspacesQuery = graphql(`
  query Workspaces {
    workspaces {
      id
      name
      slug
      contentCount
    }
  }
`);
