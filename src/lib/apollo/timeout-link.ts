import { ApolloLink } from "@apollo/client";
import { OperationTypeNode } from "graphql";
import { Observable } from "rxjs";
import { RequestTimeoutError } from "@/lib/graphql/errors";

declare module "@apollo/client" {
  interface DefaultContext {
    /** Overrides the default timeout for a single operation. */
    timeoutMs?: number;
  }
}

export interface TimeoutLinkOptions {
  queryTimeoutMs: number;
  mutationTimeoutMs: number;
}

/**
 * Fails an operation with `RequestTimeoutError` when no response arrives in
 * time. Unsubscribing from the downstream link aborts the in-flight fetch.
 *
 * A timed-out mutation has an unknown outcome: the server may still have
 * applied it. Callers are responsible for reconciling, never for retrying blindly.
 */
export class TimeoutLink extends ApolloLink {
  constructor(private readonly options: TimeoutLinkOptions) {
    super();
  }

  override request(
    operation: ApolloLink.Operation,
    forward: ApolloLink.ForwardFunction,
  ): Observable<ApolloLink.Result> {
    const timeoutMs =
      operation.getContext().timeoutMs ??
      (operation.operationType === OperationTypeNode.MUTATION
        ? this.options.mutationTimeoutMs
        : this.options.queryTimeoutMs);

    return new Observable<ApolloLink.Result>((observer) => {
      const subscription = forward(operation).subscribe({
        next: (result) => observer.next(result),
        error: (error) => {
          clearTimeout(timer);
          observer.error(error);
        },
        complete: () => {
          clearTimeout(timer);
          observer.complete();
        },
      });

      const timer = setTimeout(() => {
        subscription.unsubscribe();
        observer.error(new RequestTimeoutError(operation.operationName, timeoutMs));
      }, timeoutMs);

      return () => {
        clearTimeout(timer);
        subscription.unsubscribe();
      };
    });
  }
}
