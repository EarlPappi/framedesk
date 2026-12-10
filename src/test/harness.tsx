import { ApolloProvider } from "@apollo/client/react";
import { render, type RenderResult } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ToastProvider } from "@/components/ui/toast";
import { DevSettingsProvider } from "@/features/dev-tools/dev-settings";
import { MockServerProvider } from "@/features/dev-tools/mock-server-context";
import { createApolloClient } from "@/lib/apollo/create-client";
import type { Clock } from "@/mocks/database";
import { createHandlers } from "@/mocks/handlers";
import { MockGraphQLServer, type GraphQLRequestBody, type ScenarioSettings } from "@/mocks/server";
import { mswServer } from "./msw";
import { http } from "msw";
import { GRAPHQL_ENDPOINT } from "@/graphql/endpoint";

export const TEST_TIMEOUTS = { mutationTimeoutMs: 300, queryTimeoutMs: 2000 } as const;

interface HarnessOptions {
  settings?: Partial<ScenarioSettings>;
  /** How long the server withholds responses in timeout scenarios. */
  hangMs?: number;
  bypassClientGuards?: boolean;
  /** Server clock, for controlling time-based behaviour such as processing. */
  clock?: Clock;
}

/**
 * Runs the real Apollo client against the real mock server over HTTP,
 * intercepted by MSW, so tests exercise the same path as the browser.
 */
export function createHarness({
  settings,
  hangMs = 1500,
  bypassClientGuards = false,
  clock,
}: HarnessOptions = {}) {
  const server = new MockGraphQLServer({ settings: { latencyMs: 5, ...settings }, hangMs, clock });
  const requests: GraphQLRequestBody[] = [];
  const handle = server.handle.bind(server);
  server.handle = (body, signal) => {
    requests.push(body);
    return handle(body, signal);
  };
  mswServer.use(...createHandlers(server));

  const client = createApolloClient({ uri: "http://localhost:3000/api/graphql", ...TEST_TIMEOUTS });

  function Providers({ children }: { children: ReactNode }) {
    return (
      <MockServerProvider server={server}>
        <ApolloProvider client={client}>
          <DevSettingsProvider defaultBypassClientGuards={bypassClientGuards}>
            <TooltipProvider>
              <ToastProvider>{children}</ToastProvider>
            </TooltipProvider>
          </DevSettingsProvider>
        </ApolloProvider>
      </MockServerProvider>
    );
  }

  /**
   * Overrides responses for one operation. Return a response to replace the
   * server's, or `undefined` to let the request through unchanged.
   */
  function intercept(
    operationName: string,
    resolve: (body: GraphQLRequestBody) => Promise<Response | undefined> | Response | undefined,
  ) {
    mswServer.use(
      http.post(`*${GRAPHQL_ENDPOINT}`, async ({ request }) => {
        const body = (await request.clone().json()) as GraphQLRequestBody;
        return body.operationName === operationName ? resolve(body) : undefined;
      }),
    );
  }

  return {
    server,
    client,
    intercept,
    /** Requests for one root field, in the order the server received them. */
    requestsFor: (field: string) =>
      requests.filter((request) => request.query.includes(`${field}(`)),
    render: (ui: ReactElement): RenderResult => render(ui, { wrapper: Providers }),
  };
}
