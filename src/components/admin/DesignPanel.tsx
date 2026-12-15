"use client";
import type { PreviewDesign } from "@/components/landing/LandingPage";
import { DEFAULT_DESIGN } from "@/components/landing/LandingPage";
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
      <div className="notice warning">
        <strong>Preview only</strong>
        <p>
          The current backend does not accept design settings. These changes are
          local and cannot be saved or published. Content saves exclude these
          controls.
        </p>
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
            <input
              id={"design-" + key}
              value={value[key]}
              pattern="#[0-9a-fA-F]{6}"
              onChange={(e) => {
                if (/^#[0-9a-fA-F]{6}$/.test(e.target.value))
                  patch(key, e.target.value);
              }}
            />
            <button
              title="Reset this property"
              onClick={() => patch(key, DEFAULT_DESIGN[key])}
            >
              ↺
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
      <h3>Typography & spacing</h3>
      <div className="field">
        <label htmlFor="design-font">Font family</label>
        <select
          id="design-font"
          value={value.font}
          onChange={(e) => patch("font", e.target.value)}
        >
          {["Arial", "Georgia", "Verdana", "system-ui"].map((f) => (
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
              ↺
            </button>
          </div>
          <small>Default: {DEFAULT_DESIGN[key]} px</small>
        </div>
      ))}
      <button
        onClick={() => {
          if (window.confirm("Reset all preview styling to site defaults?"))
            onChange(DEFAULT_DESIGN);
        }}
      >
        Reset all preview styling
      </button>
    </div>
  );
}
