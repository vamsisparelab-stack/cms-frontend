import bundled from "@/data/landing.json";
import type { DraftContent, Issue, Path } from "./types";
import { SECTION_KEYS, vehicles } from "./types";
export function setAt<T>(source: T, path: Path, value: unknown): T {
  const copy = structuredClone(source);
  let node: unknown = copy;
  for (const key of path.slice(0, -1))
    node = (node as Record<string | number, unknown>)[key];
  (node as Record<string | number, unknown>)[path[path.length - 1]] = value;
  return copy;
}
export function isUpload(value: string) {
  return value.length <= 65536 && /^data:image\/webp;base64,UklGR[A-Za-z0-9+/]+={0,2}$/.test(value);
}
export function safeUrl(value: string, image = false) {
  if (!value || /[\s\\]/.test(value) || value.startsWith("//")) return false;
  if (value.startsWith("/") || (!image && value.startsWith("#"))) return true;
  try {
    const u = new URL(value);
    return (
      !u.username &&
      !u.password &&
      (u.protocol === "https:" ||
        (!image && ["mailto:", "tel:"].includes(u.protocol)))
    );
  } catch {
    return false;
  }
}
export function validate(content: DraftContent): Issue[] {
  const issues: Issue[] = [];
  const add = (path: string, message: string) => issues.push({ path, message });
  if (new TextEncoder().encode(JSON.stringify(content)).length > 512 * 1024)
    add("", "The complete draft must be smaller than 512 KiB.");
  if (content.schemaVersion !== 1)
    add("schemaVersion", "Expected schema version 1.");
  const height = content.landing.logoHeight;
  if (height !== undefined && (!Number.isInteger(height) || height < 20 || height > 48))
    add("landing.logoHeight", "Choose a logo height between 20 and 48 pixels.");
  const style = content.landing.navigationStyle;
  if (style !== undefined && !["pill", "bar", "card"].includes(style))
    add("landing.navigationStyle", "Choose a navigation style.");
  const model = content.landing.vehicleModel;
  if (model !== undefined && !Object.hasOwn(vehicles, model))
    add("landing.vehicleModel", "Choose a supported 3D vehicle.");
  const visible = content.landing.layout.sections;
  if (
    !visible.length ||
    new Set(visible).size !== visible.length ||
    visible.some((k) => !(SECTION_KEYS as readonly string[]).includes(k))
  )
    add("landing.layout.sections", "Use one or more unique built-in sections.");
  function walk(value: unknown, path: string, sample?: unknown) {
    if (typeof value === "string") {
      if (/[<>\u0000]/.test(value))
        add(path, "Plain text cannot contain angle brackets or NUL.");
      if (/\.(logoUrl|image)$/.test(path) && isUpload(value)) return;
      const max =
        path === "seo.title" ? 200 : path === "seo.description" ? 500 : 4000;
      if (value.length > max) add(path, `Maximum ${max} characters.`);
      const key = path.split(".").at(-1) || "";
      if (/href$/i.test(key) && !safeUrl(value))
        add(path, "Use an anchor, site path, HTTPS, mailto, or tel link.");
      if (key === "logoUrl" && value && (!safeUrl(value, true) || !/^(?:https:\/\/|\/)/i.test(value)))
        add(path, "Use a site path or HTTPS logo URL.");
      if (["image", "webpImage"].includes(key) && !safeUrl(value, true))
        add(path, "Use a local image path or HTTPS image URL.");
      if (key === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
        add(path, "Enter a valid email address.");
    } else if (typeof value === "number") {
      if (
        !Number.isInteger(value) ||
        value < (path.endsWith(".quantity") ? 1 : 0) ||
        value > 1e9
      )
        add(
          path,
          "Enter a valid nonnegative integer (quantity must be at least 1).",
        );
    } else if (Array.isArray(value)) {
      if (
        path.startsWith("landing.") &&
        (value.length < 1 || value.length > 100)
      )
        add(
          path,
          "Keep between 1 and 100 items; hide the section instead of deleting its last item.",
        );
      if (path === "sections" && value.length > 100)
        add(path, "Use at most 100 generic sections.");
      value.forEach((v, i) =>
        walk(v, `${path}.${i}`, Array.isArray(sample) ? sample[0] : undefined),
      );
      if (Array.isArray(sample))
        for (const item of value)
          if (item && typeof item === "object")
            for (const key of ["id", "icon"]) {
              const allowed = sample.map((s) => s?.[key]).filter(Boolean);
              if (allowed.length && !allowed.includes(item[key]))
                add(
                  `${path}.${value.indexOf(item)}.${key}`,
                  "Choose a supported value from this list.",
                );
            }
    } else if (value && typeof value === "object")
      for (const [key, v] of Object.entries(value))
        walk(
          v,
          path ? `${path}.${key}` : key,
          (sample as Record<string, unknown> | undefined)?.[key],
        );
  }
  walk(content, "", { landing: bundled });
  const parts = new Set<string>();
  content.landing.products.products.forEach((p, i) => {
    const key = p.part.trim().toLowerCase();
    if (!key || parts.has(key))
      add(
        `landing.products.products.${i}.part`,
        "Part number must be nonblank and unique.",
      );
    parts.add(key);
  });
  return issues;
}
