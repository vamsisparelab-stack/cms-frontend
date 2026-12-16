import type { StyleOverrides } from "@/components/admin/StyleControls";

export interface PreviewDesign {
  overrides?: StyleOverrides;
  brand: string;
  darkBrand: string;
  font: string;
  padding: number;
  mobilePadding: number;
  radius: number;
  headingSize: number;
  sectionBackground: string;
}
export const DEFAULT_DESIGN: PreviewDesign = {
  brand: "#8b5cf6",
  darkBrand: "#c8a5ff",
  font: "Inter",
  padding: 72,
  mobilePadding: 40,
  radius: 18,
  headingSize: 64,
  sectionBackground: "#fbfaff",
};
