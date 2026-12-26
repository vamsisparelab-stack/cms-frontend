"use client";
import { useState } from "react";
import { Button } from "@mui/material";
import { RotateCcw } from "lucide-react";
import type { PreviewDesign } from "@/components/landing/design";
import { DEFAULT_DESIGN } from "@/components/landing/design";
function HexInput({ id, value, apply }: { id: string; value: string; apply: (hex: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return <input id={id} value={draft ?? value} maxLength={7} pattern="#[0-9a-fA-F]{6}"
    onChange={event => {
      const next = event.target.value;
      if (/^#[0-9a-fA-F]{6}$/.test(next)) {
        setDraft(null);
        apply(next);
      } else setDraft(next);
    }}
    onBlur={() => setDraft(null)}
    onKeyDown={event => {
      if (event.key === "Escape" || event.key === "Enter") {
        event.preventDefault();
        event.currentTarget.blur();
      }
    }} />;
}

export default function DesignPanel({
  value,
  onChange,
}: {
  value: PreviewDesign;
  onChange: (next: PreviewDesign) => void;
}) {
  const patch = (key: keyof PreviewDesign, next: string | number) =>
    onChange({ ...value, [key]: next });
  function contrast(hex: string) {
    const rgb = hex
      .slice(1)
      .match(/../g)
      ?.map((n) => parseInt(n, 16) / 255)
      .map((n) =>
        n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4,
      ) || [0, 0, 0];
    const lum = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
    return 1.05 / (lum + 0.05);
  }
  return (
    <div className="design-panel">
      <h3>Landing page theme</h3>
      <p>Save the draft and publish to apply these colors to the live page.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8 }}>
        {[
          ["Violet", "#8b5cf6", "#c8a5ff", "#fbfaff"],
          ["Ocean", "#1555bd", "#91caff", "#f3f8ff"],
          ["Forest", "#096747", "#73e4af", "#f1fbf5"],
          ["Rose", "#ae2051", "#ff99bd", "#fff5f8"],
          ["Amber", "#92400e", "#ffcb72", "#fffaed"],
          ["Teal", "#096567", "#64dcd8", "#effcfc"],
          ["Slate", "#37465f", "#bfcee9", "#f4f6fa"],
          ["Indigo", "#4338ca", "#a5b4fc", "#f5f5ff"],
        ].map(([name, brand, darkBrand, sectionBackground]) => {
          const selected = brand === value.brand && darkBrand === value.darkBrand &&
            sectionBackground === value.sectionBackground;
          return (
            <Button key={name} aria-pressed={selected} variant="outlined"
              onClick={() => onChange({ ...value, brand, darkBrand, sectionBackground })}
              sx={{ textTransform: "none", color: brand, borderColor: selected ? brand : "#ddd",
                bgcolor: sectionBackground, boxShadow: selected ? "inset 0 0 0 1px" : "none" }}>
              <span aria-hidden style={{ width: 16, height: 16, marginRight: 6, borderRadius: "50%",
                background: `linear-gradient(120deg, ${brand} 50%, ${darkBrand} 50%)` }} />
              {name}
            </Button>
          );
        })}
      </div>
      <h3>Palette</h3>
      {(["brand", "darkBrand", "sectionBackground"] as const).map((key) => (
        <div className="field" key={key}>
          <label htmlFor={"design-" + key}>
            {key === "brand"
              ? "Light button background"
              : key === "darkBrand"
                ? "Dark button background"
                : "Light section background"}
          </label>
          <div className="color-input">
            <input
              aria-label={`${key} colour picker`}
              type="color"
              value={value[key]}
              onChange={(e) => patch(key, e.target.value)}
            />
            <HexInput id={"design-" + key} value={value[key]} apply={hex => patch(key, hex)} />
            <button
              title="Reset this property"
              onClick={() => patch(key, DEFAULT_DESIGN[key])}
            >
              <RotateCcw size={15} aria-hidden />
            </button>
          </div>
          {key === "brand" && (
            <small className={contrast(value[key]) < 4.5 ? "field-error" : ""}>
              White text contrast: {contrast(value[key]).toFixed(2)}:1{" "}
              {contrast(value[key]) < 4.5 ? "— low contrast" : "— passes 4.5:1"}
            </small>
          )}
        </div>
      ))}
      <div className="button-row">
        <button
          className="primary"
          style={{ background: value.brand, color: "#fff" }}
        >
          Light button
        </button>
        <button style={{ background: value.darkBrand, color: "#10251c" }}>
          Dark button
        </button>
      </div>
      <h3>Typography & spacing · Preview only</h3>
      <div className="field">
        <label htmlFor="design-font">Font family</label>
        <select
          id="design-font"
          value={value.font}
          onChange={(e) => patch("font", e.target.value)}
        >
          {["Inter", "Arial", "Georgia", "Verdana", "system-ui"].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </div>
      {(
        [
          ["headingSize", "Hero heading size", 28, 96],
          ["padding", "Section padding: tablet & desktop", 0, 160],
          ["mobilePadding", "Section padding: mobile ≤760 px", 0, 120],
          ["radius", "Card corner radius", 0, 48],
        ] as const
      ).map(([key, name, min, max]) => (
        <div className="field" key={key}>
          <label htmlFor={"design-" + key}>
            {name}: {value[key]} px
          </label>
          <div className="range-row">
            <input
              id={"design-" + key}
              type="range"
              min={min}
              max={max}
              value={value[key]}
              onChange={(e) => patch(key, Number(e.target.value))}
            />
            <button
              onClick={() => patch(key, DEFAULT_DESIGN[key])}
              title="Reset this property"
            >
              <RotateCcw size={15} aria-hidden />
            </button>
          </div>
          <small>Default: {DEFAULT_DESIGN[key]} px</small>
        </div>
      ))}
      <button
        onClick={() => {
          if (window.confirm("Reset palette and preview styling to site defaults?"))
            onChange(DEFAULT_DESIGN);
        }}
      >
        Reset palette and preview styling
      </button>
    </div>
  );
}
