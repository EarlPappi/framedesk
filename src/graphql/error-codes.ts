/**
 * Error codes returned in `extensions.code` of GraphQL errors.
 * Part of the API contract shared by the server and the client.
 */
export const ErrorCode = {
  Forbidden: "FORBIDDEN",
  NotFound: "NOT_FOUND",
  BadUserInput: "BAD_USER_INPUT",
  ContentNotReady: "CONTENT_NOT_READY",
  InvalidState: "INVALID_STATE",
  VersionConflict: "VERSION_CONFLICT",
  ThumbnailUnavailable: "THUMBNAIL_UNAVAILABLE",
  InternalServerError: "INTERNAL_SERVER_ERROR",
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];
