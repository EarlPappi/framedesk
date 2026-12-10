"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import type { MockGraphQLServer, MockServerSnapshot } from "@/mocks/server";

const MockServerContext = createContext<MockGraphQLServer | null>(null);

export function MockServerProvider({
  server,
  children,
}: {
  server: MockGraphQLServer;
  children: ReactNode;
}) {
  return <MockServerContext.Provider value={server}>{children}</MockServerContext.Provider>;
}

export function useMockServer(): { server: MockGraphQLServer; snapshot: MockServerSnapshot } {
  const server = useContext(MockServerContext);
  if (!server) throw new Error("useMockServer must be used within a MockServerProvider");
  const snapshot = useSyncExternalStore(server.subscribe, server.getSnapshot, server.getSnapshot);
  return { server, snapshot };
}
