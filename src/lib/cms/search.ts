import { label, SECTION_KEYS, vehicles, type DraftContent } from "./types";

export const settings = [
  "design",
  "vehicle-categories",
  "site",
  "seo",
  "layout",
];

export type SearchHit = {
  title: string;
  context: string;
  panel?: string;
  id?: string;
  area?: "preview" | "toolbar" | "rail";
};

export function searchDashboard(
  content: DraftContent,
  query: string,
  demo: boolean,
) {
  const normalize = (s: string) =>
    s.toLowerCase().replace(/[-_]+/g, " ").trim();
  const phrase = normalize(query)
    .replace(/\bcolour/g, "color")
    .replace(/\blogout\b/g, "sign out")
    .replace(/\bnavbar\b/g, "navigation");
  if (!phrase) return [];
  const terms = phrase.split(/\s+/);
  const matches: { score: number; hit: SearchHit }[] = [];
  function add(hit: SearchHit, extra = "") {
    const title = normalize(hit.title);
    const keys = normalize(hit.context + " " + title + " " + extra);
    const text = normalize(hit.context + " " + title);
    if (!terms.every((term) => keys.includes(term))) return;
    const score =
      title === phrase
        ? 0
        : title.startsWith(phrase)
          ? 1
          : title.includes(phrase)
            ? 2
            : terms.every((term) => text.includes(term))
              ? 3
              : 4;
    matches.push({ score, hit });
  }

  const { landing } = content;
  function visit(
    panel: string,
    value: unknown,
    path: string[],
    context: string,
  ) {
    if (Array.isArray(value)) {
      value.forEach((item, i) => {
        const name = item?.title || item?.label || item?.partName || item?.name;
        visit(
          panel,
          item,
          [...path, String(i)],
          context + " / " + (name ? i + 1 + ". " + name : "Item " + (i + 1)),
        );
      });
    } else if (value && typeof value === "object") {
      for (const [key, child] of Object.entries(value)) {
        if (panel === "layout" && key === "sections") continue;
        if (panel === "site" && key === "backToTop") continue;
        visit(
          panel,
          child,
          [...path, key],
          typeof child === "object" && label(key) !== context
            ? context + " / " + label(key)
            : context,
        );
      }
    } else {
      const key = path.at(-1)!;
      add(
        { panel, title: label(key), context, id: "field-" + path.join("-") },
        (key === "href" ? "url link " : "") + String(value ?? ""),
      );
    }
  }

  for (const panel of [...settings, ...SECTION_KEYS]) {
    const hidden = SECTION_KEYS.some(
      (k) => k === panel && !landing.layout.sections.includes(k),
    );
    const title = label(panel);
    const context = hidden
      ? "Hidden section"
      : settings.includes(panel)
        ? "Page settings"
        : "Page section";
    add(
      { panel, title, context },
      panel === "layout"
        ? "arrangement order hide restore action destinations"
        : panel === "navigation"
          ? "menu header navbar links"
          : panel === "design"
            ? "theme palette typography spacing"
            : "",
    );
    if (panel === "design") continue;
    const path =
      panel === "seo"
        ? ["seo"]
        : panel === "backToTop"
          ? ["landing", "site", panel]
          : ["landing", panel];
    const value =
      panel === "seo"
        ? content.seo
        : panel === "backToTop"
          ? landing.site.backToTop
          : landing[panel as keyof typeof landing];
    visit(panel, value, path, title + (hidden ? " (hidden)" : ""));
  }

  add(
    {
      panel: "site",
      title: "Logo URL",
      context: "Site / Header and footer",
      id: "field-landing-logoUrl",
    },
    "navigation branding image upload logo height size",
  );
  add(
    {
      panel: "hero",
      title: "3D vehicle model",
      context: "Hero",
      id: "vehicle-model",
    },
    Object.values(vehicles).join(" "),
  );
  add(
    {
      panel: "design",
      title: "Navigation style",
      context: "Design",
      id: "navigation-style",
    },
    "header menu floating pill full width bar rounded card",
  );
  for (const [key, title] of Object.entries({
    brand: "Light button background",
    darkBrand: "Dark button background",
    sectionBackground: "Light section background",
    font: "Font family",
    headingSize: "Hero heading size",
    padding: "Section padding tablet desktop",
    mobilePadding: "Section padding mobile",
    radius: "Card corner radius",
  }))
    add(
      {
        panel: "design",
        id: "design-" + key,
        title,
        context: "Design / Theme",
      },
      key +
        " " +
        (["brand", "darkBrand", "sectionBackground"].includes(key)
          ? "palette color colour"
          : "typography spacing"),
    );

  for (const [key, title] of Object.entries({
    element: "Element",
    breakpoint: "Device breakpoint",
    font: "Font family",
    align: "Alignment",
    color: "Text color",
    backgroundColor: "Background color",
    borderColor: "Border color",
    fontSize: "Font size",
    fontWeight: "Font weight",
    lineHeight: "Line height",
    letterSpacing: "Letter spacing",
    paddingTop: "Top padding",
    paddingBottom: "Bottom padding",
    paddingLeft: "Left padding",
    paddingRight: "Right padding",
    maxWidth: "Maximum content width",
    gap: "Item gap",
    borderWidth: "Border width",
    borderRadius: "Corner radius",
    fit: "Product image fit",
    position: "Image focal point",
  })) {
    const image = key === "fit" || key === "position";
    for (const panel of SECTION_KEYS) {
      if (panel === "backToTop" || (image && panel !== "products")) continue;
      add(
        {
          panel,
          title,
          context: label(panel) + " / Style",
          id: "style-" + key,
        },
        key,
      );
    }
  }
  function controls(
    area: NonNullable<SearchHit["area"]>,
    entries: Record<string, string>,
  ) {
    for (const [id, title] of Object.entries(entries))
      add(
        { area, id, title, context: label(area) },
        id === "theme"
          ? "dark light mode"
          : id === "device"
            ? "mobile tablet desktop custom"
            : "",
      );
  }
  controls("preview", {
    device: "Device preview",
    width: "Preview width",
    height: "Preview height",
    rotate: "Rotate preview",
    theme: "Preview theme",
  });
  controls("toolbar", {
    theme: "CMS theme",
    undo: "Undo",
    redo: "Redo",
    save: "Save draft",
    publish: "Publish",
    edit: "Edit",
    split: "Split view",
    preview: "Preview",
  });
  controls("rail", {
    download: "Download draft",
    reload: demo ? "Reset demo" : "Reload saved draft",
  });
  if (!demo) {
    controls("rail", { publication: "Check publication" });
    controls("toolbar", { logout: "Sign out" });
  }
  return matches.sort((a, b) => a.score - b.score).map((m) => m.hit);
}
