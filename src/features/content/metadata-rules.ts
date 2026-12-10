import type { ContentDetailFragment, Visibility } from "@/graphql/__generated__/graphql";

export const METADATA_LIMITS = {
  titleMaxLength: 120,
  descriptionMaxLength: 2000,
  maxTags: 10,
  tagMaxLength: 32,
} as const;

export interface MetadataValues {
  title: string;
  description: string;
  visibility: Visibility;
  tags: string;
}

export type MetadataErrors = Partial<Record<keyof MetadataValues, string>>;

export function toMetadataValues(content: ContentDetailFragment): MetadataValues {
  return {
    title: content.title,
    description: content.description,
    visibility: content.visibility,
    tags: content.tags.join(", "),
  };
}

export function parseTags(input: string): string[] {
  return [
    ...new Set(
      input
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean),
    ),
  ];
}

/** Client-side validation for fast feedback. The server validates again. */
export function validateMetadata(values: MetadataValues): MetadataErrors {
  const errors: MetadataErrors = {};
  const title = values.title.trim();
  const tags = parseTags(values.tags);

  if (!title) errors.title = "Title is required.";
  else if (title.length > METADATA_LIMITS.titleMaxLength)
    errors.title = `Title must be ${METADATA_LIMITS.titleMaxLength} characters or fewer.`;
  if (values.description.trim().length > METADATA_LIMITS.descriptionMaxLength)
    errors.description = `Description must be ${METADATA_LIMITS.descriptionMaxLength} characters or fewer.`;
  if (tags.length > METADATA_LIMITS.maxTags)
    errors.tags = `Use ${METADATA_LIMITS.maxTags} tags or fewer.`;
  else if (tags.some((tag) => tag.length > METADATA_LIMITS.tagMaxLength))
    errors.tags = `Tags must be ${METADATA_LIMITS.tagMaxLength} characters or fewer.`;

  return errors;
}

/** Whether the server's copy already matches what the user submitted. */
export function matchesServer(values: MetadataValues, content: ContentDetailFragment): boolean {
  const tags = parseTags(values.tags);
  return (
    values.title.trim() === content.title &&
    values.description.trim() === content.description &&
    values.visibility === content.visibility &&
    tags.length === content.tags.length &&
    tags.every((tag, index) => tag === content.tags[index])
  );
}

export function isDirty(values: MetadataValues, content: ContentDetailFragment): boolean {
  return !matchesServer(values, content);
}
