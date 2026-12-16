"use client";

import { useEffect, useState } from "react";
import { LandingProvider } from "@/components/landing/LandingProvider";
import LandingPage from "@/components/landing/LandingPage";
import { ThemeProvider } from "@/components/landing/ThemeProvider";
import { DEFAULT_DESIGN, type PreviewDesign } from "@/components/landing/design";
import { previewStyleSheet } from "@/components/admin/StyleControls";
import { cmsOrigin } from "@/lib/cms/client";
import type { Landing, Path } from "@/lib/cms/types";

type Preview = { landing: Landing; dark: boolean; design: PreviewDesign; edit: boolean };

function field(value: unknown, text: string, path: Path): Path | undefined {
  if (typeof value === "string" && value.trim() && text.includes(value.trim())) return path;
  if (!value || typeof value !== "object") return;
  for (const [key, item] of Object.entries(value)) {
    const match = field(item, text, [...path, Array.isArray(value) ? Number(key) : key]);
    if (match) return match;
  }
}

type Palettes = Partial<Record<"light" | "dark", Record<string, string>>>;

// Fall back to the original stylesheet when the optional design endpoint is offline.
function usePalette(dark: boolean) {
  const [palettes, setPalettes] = useState<Palettes>({});
  useEffect(() => {
    if (window.parent === window) return;
    const controller = new AbortController();
    async function load() {
      const response = await fetch(cmsOrigin() + "/api/v1/public/pages/home/design?base=1", {
        credentials: "omit", cache: "no-store", signal: controller.signal,
      });
      if (!response.ok) return;
      const result = await response.json();
      if (result?.data && !controller.signal.aborted) setPalettes(result.data);
    }
    void load().catch(() => {});
    return () => controller.abort();
  }, []);
  const colors = Object.entries((dark ? palettes.dark : palettes.light) ?? {})
    .filter(([key, value]) =>
      /^--[a-z0-9-]+$/.test(key) && typeof value === "string" &&
      /^(#[a-f0-9]{3,8}|rgb\([0-9.% /]+\)|var\(--[a-z0-9-]+\)|linear-gradient\([a-f0-9#.% ,()/degrb]+\))$/i.test(value)
    )
    .map(([key, value]) => key + ":" + value)
    .join(";");
  return `html[data-theme]{${colors}}`;
}

export default function PreviewPage() {
  const [preview, setPreview] = useState<Preview | null>(null);
  useEffect(() => {
    if (window.parent === window) return;
    function receive(event: MessageEvent) {
      if (event.source !== window.parent || event.origin !== location.origin) return;
      if (event.data?.type === "sparelab:draft") setPreview(event.data);
    }
    window.addEventListener("message", receive);
    window.parent.postMessage({ type: "sparelab:ready" }, location.origin);
    return () => window.removeEventListener("message", receive);
  }, []);

  useEffect(() => {
    if (!preview) return;
    const { landing, edit } = preview;
    function select(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a");
      if (link && !link.getAttribute("href")?.startsWith("#")) event.preventDefault();
      if (!edit || target.closest(".theme-toggle")) return;
      const key = target.closest<HTMLElement>("[data-section]")?.dataset.section as keyof Landing;
      if (!key) return;
      event.preventDefault();
      event.stopPropagation();
      const path = field(landing[key], target.textContent?.trim() || "", [key]);
      window.parent.postMessage({ type: "sparelab:select", key, path }, location.origin);
    }
    document.addEventListener("click", select, true);
    return () => document.removeEventListener("click", select, true);
  }, [preview]);

  const palette = usePalette(!!preview?.dark);
  if (!preview) return null;
  const { landing, dark, design } = preview;
  const defaults = DEFAULT_DESIGN;
  const colors = landing.palette;
  const accent = dark ? colors?.darkBrand : colors?.brand;
  const valid = (color?: string) => color && /^#[a-f0-9]{6}$/i.test(color);
  const css = [
    palette,
    valid(accent) && `html[data-theme]{--green:${accent};--green-dark:${accent};--heading-accent:${accent};--accent-strong:${accent};--color-brand-500:${accent};--color-brand-600:${accent}}`,
    !dark && valid(colors?.sectionBackground) && `html[data-theme]{--mint-bg:${colors?.sectionBackground}}`,
    design.font !== defaults.font && `body,h1,h2,h3{font-family:${design.font}!important}`,
    design.headingSize !== defaults.headingSize && `.hero h1{font-size:${design.headingSize}px}`,
    design.radius !== defaults.radius && `article,.button{border-radius:${design.radius}px!important}`,
    design.padding !== defaults.padding && `@media(min-width:761px){section[data-section]{padding-block:${design.padding}px}}`,
    design.mobilePadding !== defaults.mobilePadding && `@media(max-width:760px){section[data-section]{padding-block:${design.mobilePadding}px}}`,
    previewStyleSheet(design.overrides),
  ].filter(Boolean).join("\n");
  return (
    <LandingProvider landing={landing}>
      <ThemeProvider dark={dark}>
        <style>{css}</style>
        <LandingPage />
      </ThemeProvider>
    </LandingProvider>
  );
}
