import bundled from "@/data/landing.json";
export const vehicles = {
  default: "Original · Negotiator ’80",
  audi: "Audi",
  "mercedes-benz": "Mercedes-Benz",
  mg: "MG",
} as const;
export type Vehicle = keyof typeof vehicles;
export type Landing = typeof bundled & { logoUrl?: string;
  logoHeight?: number;
  navigationStyle?: "pill" | "bar" | "card";
  vehicleModel?: Vehicle; palette?: { brand: string; darkBrand: string; sectionBackground: string } };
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
  if (key === "seo") return "SEO";
  if (key === "oe-promise") return "OE promise";
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[-_]/g, " ")
    .replace(/^./, (c) => c.toUpperCase());
}
