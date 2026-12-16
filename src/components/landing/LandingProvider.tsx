"use client";
import { createContext, useContext } from "react";
import type { Landing } from "@/lib/cms/types";
const Context = createContext<Landing | null>(null);
export function LandingProvider({
  landing,
  children,
}: {
  landing: Landing;
  children: React.ReactNode;
}) {
  return <Context.Provider value={landing}>{children}</Context.Provider>;
}
export function useLanding() {
  const value = useContext(Context);
  if (!value) throw new Error("useLanding requires LandingProvider");
  return value;
}
export type { Landing };
