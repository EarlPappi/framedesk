import { graphql } from "@/graphql/__generated__";

export const ContentListItemFragment = graphql(`
  fragment ContentListItem on Content {
    id
    workspaceId
    title
    thumbnailUrl
    type
    status
    visibility
    durationSeconds
    updatedAt
    processing {
      status
      progress
    }
  }
`);

export const ContentDetailFragment = graphql(`
  fragment ContentDetail on Content {
    ...ContentListItem
    description
    tags
    author
    createdAt
    publishedAt
    version
  }
`);

export const WorkspaceContentQuery = graphql(`
  query WorkspaceContent($workspaceId: ID!, $filter: ContentFilter) {
    workspaceContent(workspaceId: $workspaceId, filter: $filter) {
      ...ContentListItem
    }
  }
`);

export const ContentDetailQuery = graphql(`
  query ContentDetail($workspaceId: ID!, $id: ID!) {
    content(workspaceId: $workspaceId, id: $id) {
      ...ContentDetail
    }
  }
`);

export const UpdateContentMetadataMutation = graphql(`
  mutation UpdateContentMetadata($input: UpdateContentMetadataInput!) {
    updateContentMetadata(input: $input) {
      ...ContentDetail
    }
  }
`);

export const PublishContentMutation = graphql(`
  mutation PublishContent($input: PublicationInput!) {
    publishContent(input: $input) {
      ...ContentDetail
    }
  }
`);

export const UnpublishContentMutation = graphql(`
  mutation UnpublishContent($input: PublicationInput!) {
    unpublishContent(input: $input) {
      ...ContentDetail
    }
  }
`);
