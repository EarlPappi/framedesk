import { CombinedGraphQLErrors, ServerError } from "@apollo/client/errors";
import { ErrorCode } from "@/graphql/error-codes";

/** Raised by the timeout link when no response arrives in time. */
export class RequestTimeoutError extends Error {
  override readonly name = "RequestTimeoutError";

  constructor(
    readonly operationName: string | undefined,
    readonly timeoutMs: number,
  ) {
    super(`${operationName ?? "Request"} did not respond within ${timeoutMs}ms.`);
  }

  static is(error: unknown): error is RequestTimeoutError {
    return error instanceof RequestTimeoutError;
  }
}

export type ApiErrorKind = ErrorCode | "TIMEOUT" | "NETWORK" | "UNAVAILABLE" | "UNKNOWN";

/**
 * Failures after which a mutation may or may not have been applied: the
 * request may have reached the server before the connection failed.
 */
export const AMBIGUOUS_ERROR_KINDS: ReadonlySet<ApiErrorKind> = new Set([
  "TIMEOUT",
  "NETWORK",
  "UNAVAILABLE",
]);

function graphQLErrorCodes(error: unknown): string[] {
  if (!CombinedGraphQLErrors.is(error)) return [];
  return error.errors.flatMap((graphQLError) => {
    const code = graphQLError.extensions?.code;
    return typeof code === "string" ? [code] : [];
  });
}

export function hasErrorCode(error: unknown, code: ErrorCode): boolean {
  return graphQLErrorCodes(error).includes(code);
}

const KNOWN_CODES = new Set<string>(Object.values(ErrorCode));

/** Reduces any Apollo error to a single kind the UI can act on. */
export function classifyError(error: unknown): ApiErrorKind | null {
  if (!error) return null;
  if (RequestTimeoutError.is(error)) return "TIMEOUT";
  const code = graphQLErrorCodes(error).find((candidate) => KNOWN_CODES.has(candidate));
  if (code) return code as ErrorCode;
  if (CombinedGraphQLErrors.is(error)) return "UNKNOWN";
  if (ServerError.is(error)) return error.statusCode >= 500 ? "UNAVAILABLE" : "UNKNOWN";
  if (error instanceof TypeError || (error instanceof Error && error.name === "AbortError")) {
    return "NETWORK";
  }
  return "UNKNOWN";
}

/** Field-level validation messages from a BAD_USER_INPUT error. */
export function getFieldErrors(error: unknown): Record<string, string> {
  if (!CombinedGraphQLErrors.is(error)) return {};
  for (const graphQLError of error.errors) {
    const fieldErrors = graphQLError.extensions?.fieldErrors;
    if (fieldErrors && typeof fieldErrors === "object") {
      return fieldErrors as Record<string, string>;
    }
  }
  return {};
}

const MESSAGES: Record<ApiErrorKind, string> = {
  FORBIDDEN: "You don't have permission to do this. Ask a workspace owner if you need access.",
  NOT_FOUND: "This content couldn't be found in this workspace.",
  BAD_USER_INPUT: "Some fields need attention.",
  CONTENT_NOT_READY: "This content is still processing and cannot be published yet.",
  INVALID_STATE: "This content changed since you loaded it. The latest state is now shown.",
  VERSION_CONFLICT: "Someone else changed this content since you started editing.",
  THUMBNAIL_UNAVAILABLE: "Some thumbnails could not be loaded.",
  INTERNAL_SERVER_ERROR: "The server ran into a problem. Please try again.",
  TIMEOUT: "The server took too long to respond.",
  NETWORK: "We couldn't reach the server. Check your connection and try again.",
  UNAVAILABLE: "The service is temporarily unavailable. Please try again shortly.",
  UNKNOWN: "Something went wrong. Please try again.",
};

export function describeError(error: unknown): string {
  const kind = classifyError(error);
  return kind ? MESSAGES[kind] : "";
}
