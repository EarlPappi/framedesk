/* eslint-disable */
import * as types from './graphql';
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "\n  fragment ContentListItem on Content {\n    id\n    workspaceId\n    title\n    thumbnailUrl\n    type\n    status\n    visibility\n    durationSeconds\n    updatedAt\n    processing {\n      status\n      progress\n    }\n  }\n": typeof types.ContentListItemFragmentDoc,
    "\n  fragment ContentDetail on Content {\n    ...ContentListItem\n    description\n    tags\n    author\n    createdAt\n    publishedAt\n    version\n  }\n": typeof types.ContentDetailFragmentDoc,
    "\n  query WorkspaceContent($workspaceId: ID!, $filter: ContentFilter) {\n    workspaceContent(workspaceId: $workspaceId, filter: $filter) {\n      ...ContentListItem\n    }\n  }\n": typeof types.WorkspaceContentDocument,
    "\n  query ContentDetail($workspaceId: ID!, $id: ID!) {\n    content(workspaceId: $workspaceId, id: $id) {\n      ...ContentDetail\n    }\n  }\n": typeof types.ContentDetailDocument,
    "\n  mutation UpdateContentMetadata($input: UpdateContentMetadataInput!) {\n    updateContentMetadata(input: $input) {\n      ...ContentDetail\n    }\n  }\n": typeof types.UpdateContentMetadataDocument,
    "\n  mutation PublishContent($input: PublicationInput!) {\n    publishContent(input: $input) {\n      ...ContentDetail\n    }\n  }\n": typeof types.PublishContentDocument,
    "\n  mutation UnpublishContent($input: PublicationInput!) {\n    unpublishContent(input: $input) {\n      ...ContentDetail\n    }\n  }\n": typeof types.UnpublishContentDocument,
    "\n  query WorkspacePermissions($workspaceId: ID!) {\n    workspacePermissions(workspaceId: $workspaceId) {\n      workspaceId\n      role\n      canEditMetadata\n      canPublish\n      canUnpublish\n    }\n  }\n": typeof types.WorkspacePermissionsDocument,
    "\n  query Workspaces {\n    workspaces {\n      id\n      name\n      slug\n      contentCount\n    }\n  }\n": typeof types.WorkspacesDocument,
};
const documents: Documents = {
    "\n  fragment ContentListItem on Content {\n    id\n    workspaceId\n    title\n    thumbnailUrl\n    type\n    status\n    visibility\n    durationSeconds\n    updatedAt\n    processing {\n      status\n      progress\n    }\n  }\n": types.ContentListItemFragmentDoc,
    "\n  fragment ContentDetail on Content {\n    ...ContentListItem\n    description\n    tags\n    author\n    createdAt\n    publishedAt\n    version\n  }\n": types.ContentDetailFragmentDoc,
    "\n  query WorkspaceContent($workspaceId: ID!, $filter: ContentFilter) {\n    workspaceContent(workspaceId: $workspaceId, filter: $filter) {\n      ...ContentListItem\n    }\n  }\n": types.WorkspaceContentDocument,
    "\n  query ContentDetail($workspaceId: ID!, $id: ID!) {\n    content(workspaceId: $workspaceId, id: $id) {\n      ...ContentDetail\n    }\n  }\n": types.ContentDetailDocument,
    "\n  mutation UpdateContentMetadata($input: UpdateContentMetadataInput!) {\n    updateContentMetadata(input: $input) {\n      ...ContentDetail\n    }\n  }\n": types.UpdateContentMetadataDocument,
    "\n  mutation PublishContent($input: PublicationInput!) {\n    publishContent(input: $input) {\n      ...ContentDetail\n    }\n  }\n": types.PublishContentDocument,
    "\n  mutation UnpublishContent($input: PublicationInput!) {\n    unpublishContent(input: $input) {\n      ...ContentDetail\n    }\n  }\n": types.UnpublishContentDocument,
    "\n  query WorkspacePermissions($workspaceId: ID!) {\n    workspacePermissions(workspaceId: $workspaceId) {\n      workspaceId\n      role\n      canEditMetadata\n      canPublish\n      canUnpublish\n    }\n  }\n": types.WorkspacePermissionsDocument,
    "\n  query Workspaces {\n    workspaces {\n      id\n      name\n      slug\n      contentCount\n    }\n  }\n": types.WorkspacesDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = graphql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function graphql(source: string): unknown;

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment ContentListItem on Content {\n    id\n    workspaceId\n    title\n    thumbnailUrl\n    type\n    status\n    visibility\n    durationSeconds\n    updatedAt\n    processing {\n      status\n      progress\n    }\n  }\n"): (typeof documents)["\n  fragment ContentListItem on Content {\n    id\n    workspaceId\n    title\n    thumbnailUrl\n    type\n    status\n    visibility\n    durationSeconds\n    updatedAt\n    processing {\n      status\n      progress\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment ContentDetail on Content {\n    ...ContentListItem\n    description\n    tags\n    author\n    createdAt\n    publishedAt\n    version\n  }\n"): (typeof documents)["\n  fragment ContentDetail on Content {\n    ...ContentListItem\n    description\n    tags\n    author\n    createdAt\n    publishedAt\n    version\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query WorkspaceContent($workspaceId: ID!, $filter: ContentFilter) {\n    workspaceContent(workspaceId: $workspaceId, filter: $filter) {\n      ...ContentListItem\n    }\n  }\n"): (typeof documents)["\n  query WorkspaceContent($workspaceId: ID!, $filter: ContentFilter) {\n    workspaceContent(workspaceId: $workspaceId, filter: $filter) {\n      ...ContentListItem\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query ContentDetail($workspaceId: ID!, $id: ID!) {\n    content(workspaceId: $workspaceId, id: $id) {\n      ...ContentDetail\n    }\n  }\n"): (typeof documents)["\n  query ContentDetail($workspaceId: ID!, $id: ID!) {\n    content(workspaceId: $workspaceId, id: $id) {\n      ...ContentDetail\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateContentMetadata($input: UpdateContentMetadataInput!) {\n    updateContentMetadata(input: $input) {\n      ...ContentDetail\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateContentMetadata($input: UpdateContentMetadataInput!) {\n    updateContentMetadata(input: $input) {\n      ...ContentDetail\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation PublishContent($input: PublicationInput!) {\n    publishContent(input: $input) {\n      ...ContentDetail\n    }\n  }\n"): (typeof documents)["\n  mutation PublishContent($input: PublicationInput!) {\n    publishContent(input: $input) {\n      ...ContentDetail\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UnpublishContent($input: PublicationInput!) {\n    unpublishContent(input: $input) {\n      ...ContentDetail\n    }\n  }\n"): (typeof documents)["\n  mutation UnpublishContent($input: PublicationInput!) {\n    unpublishContent(input: $input) {\n      ...ContentDetail\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query WorkspacePermissions($workspaceId: ID!) {\n    workspacePermissions(workspaceId: $workspaceId) {\n      workspaceId\n      role\n      canEditMetadata\n      canPublish\n      canUnpublish\n    }\n  }\n"): (typeof documents)["\n  query WorkspacePermissions($workspaceId: ID!) {\n    workspacePermissions(workspaceId: $workspaceId) {\n      workspaceId\n      role\n      canEditMetadata\n      canPublish\n      canUnpublish\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Workspaces {\n    workspaces {\n      id\n      name\n      slug\n      contentCount\n    }\n  }\n"): (typeof documents)["\n  query Workspaces {\n    workspaces {\n      id\n      name\n      slug\n      contentCount\n    }\n  }\n"];

export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;