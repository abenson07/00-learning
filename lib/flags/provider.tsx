"use client";

import * as React from "react";

import type { Flags } from "./server";

const FlagContext = React.createContext<Flags>({});

export function FlagProvider({ flags, children }: { flags: Flags; children: React.ReactNode }) {
  return <FlagContext.Provider value={flags}>{children}</FlagContext.Provider>;
}

export function useFlag(key: string): boolean {
  return React.useContext(FlagContext)[key] === true;
}
