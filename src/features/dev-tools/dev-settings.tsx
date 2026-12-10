"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

interface DevSettings {
  /**
   * Enables actions the client would normally hide or disable, so reviewers
   * can observe the server rejecting them.
   */
  bypassClientGuards: boolean;
  setBypassClientGuards: (value: boolean) => void;
}

const DevSettingsContext = createContext<DevSettings | null>(null);

interface DevSettingsProviderProps {
  children: ReactNode;
  defaultBypassClientGuards?: boolean;
}

export function DevSettingsProvider({
  children,
  defaultBypassClientGuards = false,
}: DevSettingsProviderProps) {
  const [bypassClientGuards, setBypassClientGuards] = useState(defaultBypassClientGuards);
  const value = useMemo(
    () => ({ bypassClientGuards, setBypassClientGuards }),
    [bypassClientGuards],
  );
  return <DevSettingsContext.Provider value={value}>{children}</DevSettingsContext.Provider>;
}

export function useDevSettings(): DevSettings {
  const value = useContext(DevSettingsContext);
  if (!value) throw new Error("useDevSettings must be used within a DevSettingsProvider");
  return value;
}
