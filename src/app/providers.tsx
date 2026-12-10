"use client";

import { ApolloProvider } from "@apollo/client/react";
import { ThemeProvider } from "next-themes";
import { useEffect, useState, type ReactNode } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ToastProvider } from "@/components/ui/toast";
import { DevSettingsProvider } from "@/features/dev-tools/dev-settings";
import { MockServerProvider } from "@/features/dev-tools/mock-server-context";
import { createApolloClient } from "@/lib/apollo/create-client";
import type { MockGraphQLServer } from "@/mocks/server";
import { BootScreen } from "./boot-screen";

type BootState =
  | { status: "starting" }
  | { status: "ready"; server: MockGraphQLServer }
  | { status: "failed"; message: string };

/**
 * The GraphQL backend runs in a service worker, so nothing that issues
 * requests renders until the worker is active.
 */
function useMockBackend(): BootState {
  const [state, setState] = useState<BootState>({ status: "starting" });

  useEffect(() => {
    let cancelled = false;
    import("@/mocks/browser")
      .then(async ({ startMockWorker, mockServer }) => {
        await startMockWorker();
        if (!cancelled) setState({ status: "ready", server: mockServer });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({
            status: "failed",
            message: error instanceof Error ? error.message : "The mock backend failed to start.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => createApolloClient());
  const backend = useMockBackend();

  return (
    <ThemeProvider
      attribute="class"
      themes={["light", "dark"]}
      defaultTheme="light"
      enableSystem={false}
      storageKey="framedesk-theme"
      disableTransitionOnChange
    >
      {backend.status === "ready" ? (
        <MockServerProvider server={backend.server}>
          <ApolloProvider client={client}>
            <DevSettingsProvider>
              <TooltipProvider delayDuration={250}>
                <ToastProvider>{children}</ToastProvider>
              </TooltipProvider>
            </DevSettingsProvider>
          </ApolloProvider>
        </MockServerProvider>
      ) : (
        <BootScreen error={backend.status === "failed" ? backend.message : null} />
      )}
    </ThemeProvider>
  );
}
