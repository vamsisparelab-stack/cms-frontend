"use client";
import { useRef } from "react";
import { ArrowUp, ArrowDown, Trash2, Plus } from "lucide-react";
/* eslint-disable @next/next/no-img-element -- Validated CMS URL preview. */
import { label, type Path, type Issue } from "@/lib/cms/types";
import bundled from "@/data/landing.json";
import ImagePicker from "./ImagePicker";
import { isUpload, safeUrl } from "@/lib/cms/validation";
interface Props {
  value: unknown;
  path: Path;
  onChange: (path: Path, value: unknown) => void;
  sample?: unknown;
  issues: Issue[];
  disabled?: boolean;
}
export default function FieldGroup({
  value,
  path,
  onChange,
  sample,
  issues,
  disabled = false,
}: Props) {
  const addedRow = useRef<number | null>(null);
  const name = String(path.at(-1) ?? "Content");
  const id = "field-" + path.join("-");
  const issue = issues.find((i) => i.path === path.join("."));
  const opts = {
    id,
    disabled,
    "aria-invalid": !!issue,
    "aria-describedby": issue ? id + "-error" : undefined,
  };
  if (Array.isArray(value)) {
    const listPath = path.join(".");
    const blankTemplate =
      listPath === "landing.products.products"
        ? bundled.products.products[0]
        : listPath === "landing.navigation.links"
          ? bundled.navigation.links[0]
          : null;
    const original = Array.isArray(sample) ? sample : [];
    return (
      <fieldset className="array-fields" disabled={disabled}>
        <legend>
          {label(name)} <span className="count">{value.length}</span>
        </legend>
        {value.map((item, i) => {
          const object =
            item && typeof item === "object"
              ? (item as Record<string, unknown>)
              : {};
          const title = String(
            object.title ||
              object.partName ||
              object.label ||
              object.name ||
              object.part ||
              `Item ${i + 1}`,
          );
          return (
            <details
              key={i}
              className="array-item"
              ref={(row) => {
                if (row && addedRow.current === i) {
                  addedRow.current = null;
                  row.open = true;
                  row.querySelector("input")?.focus();
                }
              }}
            >
              <summary>
                {i + 1}. {title}
              </summary>
              <div className="item-actions">
                <button
                  type="button"
                  disabled={disabled || i === 0}
                  aria-label={`Move ${title} up`}
                  onClick={() => {
                    const next = [...value];
                    [next[i - 1], next[i]] = [next[i], next[i - 1]];
                    onChange(path, next);
                  }}
                >
                  <ArrowUp size={15} aria-hidden />
                </button>
                <button
                  type="button"
                  disabled={disabled || i === value.length - 1}
                  aria-label={`Move ${title} down`}
                  onClick={() => {
                    const next = [...value];
                    [next[i + 1], next[i]] = [next[i], next[i + 1]];
                    onChange(path, next);
                  }}
                >
                  <ArrowDown size={15} aria-hidden />
                </button>
                <button
                  type="button"
                  disabled={disabled || value.length <= 1}
                  onClick={() => {
                    if (
                      window.confirm(
                        `Remove ${title}? You can Undo this change.`,
                      )
                    )
                      onChange(
                        path,
                        value.filter((_, j) => j !== i),
                      );
                  }}
                >
                  <Trash2 size={15} aria-hidden /> Remove
                </button>
              </div>
              <FieldGroup
                value={item}
                path={[...path, i]}
                onChange={onChange}
                sample={original[0]}
                issues={issues}
                disabled={disabled}
              />
            </details>
          );
        })}
        <button
          type="button"
          disabled={disabled || value.length >= 100}
          onClick={() => {
            if (blankTemplate) addedRow.current = value.length;
            onChange(path, [
              ...value,
              blankTemplate
                ? Object.fromEntries(Object.keys(blankTemplate).map((key) => [key, ""]))
                : structuredClone(value[0] ?? original[0] ?? "New item"),
            ]);
          }}
        >
          <Plus size={15} aria-hidden /> Add{" "}
          {label(name).replace(/s$/, "").toLowerCase()}
        </button>
      </fieldset>
    );
  }
  if (value && typeof value === "object")
    return (
      <div className="object-fields">
        {path.length > 2 && typeof path.at(-1) === "string" && (
          <h3>{label(name)}</h3>
        )}
        {Object.keys({ ...(sample as object), ...value })
          .filter((key) => Object.hasOwn(value, key))
          .map((key) => (
            <FieldGroup
              key={key}
              value={(value as Record<string, unknown>)[key]}
              path={[...path, key]}
              onChange={onChange}
              sample={(sample as Record<string, unknown> | undefined)?.[key]}
              issues={issues}
              disabled={disabled}
            />
          ))}
      </div>
    );
  const key = String(path.at(-1));
  const image = ["image", "webpImage", "logoUrl"].includes(key);
  const uploaded = image && typeof value === "string" && isUpload(value);
  const link = /href$/i.test(key);
  let options: string[] = [];
  if (["icon", "id"].includes(key)) {
    let defaults: unknown = bundled;
    const keys = path[0] === "landing" ? path.slice(1, -2) : path.slice(0, -2);
    for (const segment of keys)
      defaults =
        typeof segment === "number" && Array.isArray(defaults)
          ? defaults[0]
          : (defaults as Record<string, unknown> | undefined)?.[
              String(segment)
            ];
    if (Array.isArray(defaults))
      options = [
        ...new Set(
          defaults
            .map((v) => (v as Record<string, unknown>)[key])
            .filter((v): v is string => typeof v === "string"),
        ),
      ];
    if (!options.length && typeof sample === "string") options = [sample];
  }
  const multiline =
    typeof value === "string" &&
    (["description", "text", "quote", "detail", "fitmentDetails"].includes(
      key,
    ) ||
      (typeof sample === "string" && sample.length > 90));
  return (
    <div className={multiline || image || link ? "field wide" : "field"}>
      <label htmlFor={id}>{key === "logoUrl" ? "Logo URL" : label(name)}</label>
      {typeof value === "boolean" ? (
        <input
          {...opts}
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(path, e.target.checked)}
        />
      ) : typeof value === "number" ? (
        <input
          {...opts}
          type="number"
          min={key === "quantity" ? 1 : 0}
          max={1000000000}
          step="1"
          value={value}
          onChange={(e) =>
            onChange(path, e.target.value === "" ? 0 : Number(e.target.value))
          }
        />
      ) : options.length > 0 ? (
        <select
          {...opts}
          value={String(value ?? "")}
          onChange={(e) => onChange(path, e.target.value)}
        >
          {options.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      ) : multiline ? (
        <textarea
          {...opts}
          rows={3}
          maxLength={path.join(".") === "seo.description" ? 500 : 4000}
          value={value}
          onChange={(e) => onChange(path, e.target.value)}
        />
      ) : (
        <input
          {...opts}
          type={key === "email" ? "email" : "text"}
          maxLength={path.join(".") === "seo.title" ? 200 : 4000}
          placeholder={uploaded ? "Replace uploaded image with a URL" : undefined}
          value={uploaded ? "" : String(value ?? "")}
          onChange={(e) => onChange(path, e.target.value)}
        />
      )}
      <datalist id={id + "-choices"}>
        {options.map((x) => (
          <option key={x} value={x} />
        ))}
      </datalist>
      {(key === "logoUrl" || key === "image") && (
        <ImagePicker
          logo={key === "logoUrl"}
          disabled={disabled}
          onSelect={(url) => onChange(path, url)}
        />
      )}
      {key === "logoUrl" && !!value && (
        <button type="button" disabled={disabled} onClick={() => onChange(path, "")}>
          Restore default logo
        </button>
      )}
      {(image || link) && (
        <small>
          {key === "logoUrl"
            ? "Header and footer logo. Use a file, HTTPS URL or site path."
            : image
            ? "For URLs, update both sources. An uploaded photo overrides the WebP URL."
            : "Anchor, site path, HTTPS, mailto, or tel."}
        </small>
      )}
      {image && !issue && typeof value === "string" && (uploaded || safeUrl(value, true)) && (
        <img
          className="field-image"
          src={value}
          alt="Image source preview"
          onError={(e) => {
            e.currentTarget.alt = "Image failed to load — check this URL.";
          }}
        />
      )}
      {issue && (
        <p className="field-error" id={id + "-error"}>
          {issue.message}
        </p>
      )}
    </div>
  );
}
