/**
 * The FrameDesk GraphQL contract.
 *
 * This SDL is the single source of truth for both the mock server, which
 * executes it with graphql-js, and GraphQL Code Generator, which derives the
 * client's TypeScript types from it.
 */
export const typeDefs = /* GraphQL */ `
  "ISO-8601 date-time string in UTC."
  scalar DateTime

  enum Role {
    OWNER
    EDITOR
    VIEWER
  }

  enum ContentType {
    VIDEO
    ARTICLE
    IMAGE
    PODCAST
  }

  enum PublicationStatus {
    DRAFT
    PUBLISHED
  }

  enum Visibility {
    PUBLIC
    UNLISTED
    PRIVATE
  }

  enum ProcessingStatus {
    QUEUED
    PROCESSING
    READY
    FAILED
  }

  type Workspace {
    id: ID!
    name: String!
    slug: String!
    contentCount: Int!
  }

  "Capabilities granted to the current viewer in a workspace."
  type WorkspacePermissions {
    workspaceId: ID!
    role: Role!
    canEditMetadata: Boolean!
    canPublish: Boolean!
    canUnpublish: Boolean!
  }

  type Processing {
    status: ProcessingStatus!
    "Completion percentage between 0 and 100."
    progress: Int!
  }

  type Content {
    id: ID!
    workspaceId: ID!
    title: String!
    description: String!
    "Null when the thumbnail could not be resolved."
    thumbnailUrl: String
    type: ContentType!
    status: PublicationStatus!
    visibility: Visibility!
    processing: Processing!
    durationSeconds: Int
    tags: [String!]!
    author: String!
    createdAt: DateTime!
    updatedAt: DateTime!
    publishedAt: DateTime
    "Metadata revision, used for optimistic concurrency control."
    version: Int!
  }

  input ContentFilter {
    search: String
    type: ContentType
    status: PublicationStatus
    visibility: Visibility
  }

  type Query {
    workspaces: [Workspace!]!
    workspacePermissions(workspaceId: ID!): WorkspacePermissions!
    workspaceContent(workspaceId: ID!, filter: ContentFilter): [Content!]!
    content(workspaceId: ID!, id: ID!): Content
  }

  input UpdateContentMetadataInput {
    workspaceId: ID!
    id: ID!
    "The version the edit was based on. Rejected with VERSION_CONFLICT if stale."
    expectedVersion: Int!
    title: String!
    description: String!
    visibility: Visibility!
    tags: [String!]!
  }

  input PublicationInput {
    workspaceId: ID!
    id: ID!
    "Client-generated key. Repeating a request with the same key is safe."
    idempotencyKey: ID!
  }

  type Mutation {
    updateContentMetadata(input: UpdateContentMetadataInput!): Content!
    publishContent(input: PublicationInput!): Content!
    unpublishContent(input: PublicationInput!): Content!
  }
`;
