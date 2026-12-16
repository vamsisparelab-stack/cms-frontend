"use client";
import { ArrowUp, ArrowDown, Trash2, Plus } from "lucide-react";
/* eslint-disable @next/next/no-img-element -- Validated CMS URL preview. */
import { label, type Path, type Issue } from "@/lib/cms/types";
import bundled from "@/data/landing.json";
import { safeUrl } from "@/lib/cms/validation";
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
            <details key={i} className="array-item">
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
          onClick={() =>
            onChange(path, [
              ...value,
              structuredClone(value[0] ?? original[0] ?? "New item"),
            ])
          }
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
  const image = ["image", "webpImage"].includes(key);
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
      <label htmlFor={id}>{label(name)}</label>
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
          value={String(value ?? "")}
          onChange={(e) => onChange(path, e.target.value)}
        />
      )}
      <datalist id={id + "-choices"}>
        {options.map((x) => (
          <option key={x} value={x} />
        ))}
      </datalist>
      {(image || link) && (
        <small>
          {image
            ? "Local image path or HTTPS URL. Update both image sources."
            : "Anchor, site path, HTTPS, mailto, or tel."}
        </small>
      )}
      {image && typeof value === "string" && safeUrl(value, true) && (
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
