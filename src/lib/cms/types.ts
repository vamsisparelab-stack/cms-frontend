import bundled from "@/data/landing.json";
export type Landing = typeof bundled;
export type Json =
  | string
  | number
  | boolean
  | null
  | Json[]
  | { [key: string]: Json };
export interface DraftContent {
  schemaVersion: 1;
  seo: { title: string; description: string };
  landing: Landing;
  sections: Json[];
}
export interface Draft {
  id: string;
  revision: number;
  content: DraftContent;
  savedAt: string;
}
export interface Publication {
  id: string;
  publishedVersionId: string;
  version: number;
}
export interface Health {
  message: string;
  status: string;
  cpu: {
    usagePercent: number | null;
    status: "normal" | "high" | "unavailable";
  };
  uptimeSeconds: { process: number; system: number };
}
export interface PublicSnapshot {
  data: {
    slug: string;
    version: number;
    landing: Landing;
    seo: DraftContent["seo"];
  };
  meta: { publishedAt: string };
}
export type Path = (string | number)[];
export interface Issue {
  path: string;
  message: string;
}
export const SECTION_KEYS = [
  "navigation",
  "hero",
  "network",
  "trust",
  "search",
  "products",
  "oe-promise",
  "workflow",
  "telemetry",
  "categories",
  "footer",
  "backToTop",
] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];
export const PANEL_KEYS = [
  ...SECTION_KEYS.filter((k) => k !== "backToTop"),
  "vehicle-categories",
  "site",
  "layout",
  "seo",
] as const;
export function label(key: string) {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[-_]/g, " ")
    .replace(/^./, (c) => c.toUpperCase());
}
