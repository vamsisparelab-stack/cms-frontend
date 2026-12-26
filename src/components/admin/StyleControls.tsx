"use client";
import { RotateCcw } from "lucide-react";
import { label, SECTION_KEYS } from "@/lib/cms/types";
import type { PreviewDesign } from "@/components/landing/design";
import { useState } from "react";
export type StyleValues = Record<string, string | number>;
export type StyleOverrides = Record<
  string,
  Partial<Record<"base" | "mobile" | "tablet" | "desktop", StyleValues>>
>;
const properties = [
  ["fontSize", "Font size", 8, 120],
  ["fontWeight", "Font weight", 100, 900],
  ["lineHeight", "Line height", 0.8, 3],
  ["letterSpacing", "Letter spacing", -3, 12],
  ["paddingTop", "Top padding", 0, 200],
  ["paddingBottom", "Bottom padding", 0, 200],
  ["paddingLeft", "Left padding", 0, 160],
  ["paddingRight", "Right padding", 0, 160],
  ["maxWidth", "Maximum content width", 120, 2000],
  ["gap", "Item gap", 0, 100],
  ["borderWidth", "Border width", 0, 12],
  ["borderRadius", "Corner radius", 0, 100],
] as const;
export default function StyleControls({
  design,
  onChange,
  section,
  initialImage = false,
}: {
  initialImage?: boolean;
  design: PreviewDesign;
  onChange: (v: PreviewDesign) => void;
  section: string;
}) {
  const [element, setElement] = useState(initialImage ? "image" : "section");
  const [breakpoint, setBreakpoint] = useState<
    "base" | "mobile" | "tablet" | "desktop"
  >("base");
  const [target, setTarget] = useState(
    (SECTION_KEYS as readonly string[]).includes(section) ? section : "hero",
  );
  const scope = `${target}:${element}`;
  const values = design.overrides?.[scope]?.[breakpoint] || {};
  const inherited = design.overrides?.[scope]?.base || {};
  function update(key: string, value: string | number) {
    const overrides = structuredClone(design.overrides || {});
    const current = overrides[scope] || {};
    const next = { ...current[breakpoint] };
    if (value === "") delete next[key];
    else next[key] = value;
    overrides[scope] = { ...current, [breakpoint]: next };
    onChange({ ...design, overrides });
  }
  function resetScope() {
    const overrides = structuredClone(design.overrides || {});
    delete overrides[scope];
    onChange({ ...design, overrides });
  }
  const image = element === "image";
  return (
    <div className="fine-styles">
      <h3>Section & element detail</h3>
      <p className="panel-hint">
        Preview only. An empty control inherits site or base styling.
      </p>
      <div className="field">
        <label htmlFor="style-section">Section</label>
        <select
          id="style-section"
          value={target}
          onChange={(e) => setTarget(e.target.value)}
        >
          {SECTION_KEYS.filter((s) => s !== "backToTop").map((s) => (
            <option key={s} value={s}>
              {label(s)}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="style-element">Element</label>
        <select
          id="style-element"
          value={element}
          onChange={(e) => setElement(e.target.value)}
        >
          {[
            "section",
            "heading",
            "description",
            "button",
            "link",
            "card",
            ...(target === "products" ? ["price", "badge", "image"] : []),
          ].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="style-breakpoint">Apply override to</label>
        <select
          id="style-breakpoint"
          value={breakpoint}
          onChange={(e) => setBreakpoint(e.target.value as typeof breakpoint)}
        >
          <option value="base">All devices (base)</option>
          <option value="mobile">Mobile ≤760px</option>
          <option value="tablet">Tablet 761–1050px</option>
          <option value="desktop">Desktop ≥1051px</option>
        </select>
      </div>
      {!image && (
        <>
          <div className="field">
            <label htmlFor="style-font">Font family</label>
            <select
              id="style-font"
              value={values.fontFamily ?? ""}
              onChange={(e) => update("fontFamily", e.target.value)}
            >
              <option value="">Inherited</option>
              {["Arial", "Georgia", "Verdana", "system-ui"].map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="style-align">Alignment</label>
            <select
              id="style-align"
              value={values.textAlign ?? ""}
              onChange={(e) => update("textAlign", e.target.value)}
            >
              <option value="">Inherited</option>
              {["left", "center", "right"].map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </div>
          {["color", "backgroundColor", "borderColor"].map((key) => (
            <div className="field" key={key}>
              <label htmlFor={`style-${key}`}>{label(key)}</label>
              <div className="color-input">
                <input
                  aria-label={`${label(key)} picker`}
                  type="color"
                  value={String(values[key] || inherited[key] || "#176b50")}
                  onChange={(e) => update(key, e.target.value)}
                />
                <input
                  id={`style-${key}`}
                  placeholder="Inherited"
                  defaultValue={values[key] || ""}
                  key={scope + breakpoint + String(values[key])}
                  pattern="#[0-9a-fA-F]{6}"
                  onBlur={(e) => {
                    if (
                      /^#[0-9a-fA-F]{6}$/.test(e.target.value) ||
                      e.target.value === ""
                    )
                      update(key, e.target.value);
                    else e.target.setCustomValidity("Use a #RRGGBB colour.");
                  }}
                  onChange={(e) => e.target.setCustomValidity("")}
                />
                <button
                  title={`Reset ${label(key)}`}
                  onClick={() => update(key, "")}
                >
                  <RotateCcw size={15} aria-hidden />
                </button>
              </div>
            </div>
          ))}
          {properties
            .filter(
              ([key]) =>
                element === "section" || !["maxWidth", "gap"].includes(key),
            )
            .map(([key, title, min, max]) => (
              <div className="field" key={key}>
                <label htmlFor={`style-${key}`}>{title}</label>
                <div className="range-row">
                  <input
                    id={`style-${key}`}
                    type="number"
                    min={min}
                    max={max}
                    step={
                      key === "lineHeight"
                        ? 0.1
                        : key === "fontWeight"
                          ? 100
                          : 1
                    }
                    value={values[key] ?? ""}
                    placeholder={`Inherited${inherited[key] !== undefined ? ": " + inherited[key] : ""}`}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (e.target.value === "") update(key, "");
                      else if (n >= min && n <= max) update(key, n);
                    }}
                  />
                  <button
                    title={`Reset ${title}`}
                    onClick={() => update(key, "")}
                  >
                    <RotateCcw size={15} aria-hidden />
                  </button>
                </div>
              </div>
            ))}
        </>
      )}
      {image && (
        <>
          <div className="field">
            <label htmlFor="style-fit">Product image fit</label>
            <select
              id="style-fit"
              value={values.objectFit ?? ""}
              onChange={(e) => update("objectFit", e.target.value)}
            >
              <option value="">Inherited (contain)</option>
              <option>contain</option>
              <option>cover</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="style-position">Focal point</label>
            <select
              id="style-position"
              value={values.objectPosition ?? ""}
              onChange={(e) => update("objectPosition", e.target.value)}
            >
              <option value="">Inherited (center)</option>
              {["center", "top", "bottom", "left", "right"].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>
        </>
      )}
      <button onClick={resetScope}>Reset {label(element)} overrides</button>
    </div>
  );
}
export function previewStyleSheet(overrides: StyleOverrides = {}) {
  const selectors: Record<string, string> = {
    section: "",
    heading: " h1, $ h2",
    description: " p",
    button: " .button, $ button",
    link: " a",
    card: " article, $ .category-card",
    price: " .product-card__price strong",
    badge: " .brand-badge, $ .type-badge",
    image: " .product-card img",
  };
  const numeric = new Set(properties.map((p) => p[0] as string));
  const unitless = new Set(["fontWeight", "lineHeight"]);
  const css = (values: StyleValues) =>
    Object.entries(values)
      .map(([key, value]) => {
        let valid = false;
        if (numeric.has(key) && typeof value === "number") {
          const row = properties.find((p) => p[0] === key);
          valid =
            !!row &&
            Number.isFinite(value) &&
            value >= row[2] &&
            value <= row[3];
        } else if (["color", "backgroundColor", "borderColor"].includes(key))
          valid = typeof value === "string" && /^#[a-fA-F0-9]{6}$/.test(value);
        else if (key === "fontFamily")
          valid = ["Arial", "Georgia", "Verdana", "system-ui"].includes(
            String(value),
          );
        else if (key === "textAlign")
          valid = ["left", "center", "right"].includes(String(value));
        else if (key === "objectFit")
          valid = ["contain", "cover"].includes(String(value));
        else if (key === "objectPosition")
          valid = ["center", "top", "bottom", "left", "right"].includes(
            String(value),
          );
        return valid
          ? `${key.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase())}:${value}${typeof value === "number" && !unitless.has(key) ? "px" : ""};`
          : "";
      })
      .join("");
  let result = "";
  for (const [scope, breakpoints] of Object.entries(overrides)) {
    const [section, element] = scope.split(":");
    if (
      !(SECTION_KEYS as readonly string[]).includes(section) ||
      !(element in selectors)
    )
      continue;
    const base = `.landing-root [data-section="${section}"]`;
    const selector = base + selectors[element].replaceAll("$", base);
    for (const [device, values] of Object.entries(breakpoints)) {
      if (!values) continue;
      const rule = `${selector}{${css(values)}}`;
      const media: Record<string, string> = {
        mobile: "(max-width:760px)",
        tablet: "(min-width:761px) and (max-width:1050px)",
        desktop: "(min-width:1051px)",
      };
      result +=
        device === "base"
          ? rule
          : media[device]
            ? `@media ${media[device]}{${rule}}`
            : "";
    }
  }
  return result;
}
