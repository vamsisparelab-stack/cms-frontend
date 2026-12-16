"use client";

import { useEffect, useState } from "react";
import { Car, RefreshCw } from "lucide-react";
import { cms } from "@/lib/cms/client";
import { vehicles, type Vehicle } from "@/lib/cms/types";

export default function VehiclePicker({
  value = "default",
  disabled,
  onChange,
}: {
  value?: Vehicle;
  disabled: boolean;
  onChange: (model: Vehicle) => void;
}) {
  const [available, setAvailable] = useState<string[] | null>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    cms
      .vehicles(controller.signal)
      .then((ids) => {
        if (!controller.signal.aborted)
          setAvailable(Array.isArray(ids) ? ids : null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setAvailable(null);
      });
    return () => controller.abort();
  }, [attempt]);

  return (
    <div className="field wide vehicle-picker">
      <label htmlFor="vehicle-model">
        <Car size={17} aria-hidden /> 3D vehicle
      </label>
      <div className="button-row">
        <select
          id="vehicle-model"
          value={value}
          disabled={disabled}
          aria-describedby="model-hint"
          onChange={(event) => onChange(event.target.value as Vehicle)}
        >
          {Object.entries(vehicles).map(([id, label]) => {
            const missing = id !== "default" && !available?.includes(id);
            return (
              <option key={id} value={id} disabled={missing}>
                {label}
                {missing ? " (unavailable)" : ""}
              </option>
            );
          })}
        </select>
        <button
          type="button"
          aria-label="Refresh vehicle list"
          title="Refresh vehicle list"
          disabled={available === undefined || disabled}
          onClick={() => {
            setAvailable(undefined);
            setAttempt(attempt + 1);
          }}
        >
          <RefreshCw
            size={16}
            className={available === undefined ? "busy-icon" : ""}
          />
        </button>
      </div>
      <small id="model-hint" role="status">
        {available === undefined
          ? "Checking installed models…"
          : available === null
            ? "Could not check the vehicle library. Retry when the API is available."
            : value !== "default" && !available.includes(value)
              ? "The selected model is missing. The original car will appear instead."
              : !available.length
                ? "Add the Audi, Mercedes-Benz or MG GLB files to the backend vehicles folder, then refresh this list."
                : "Switch to Split to inspect the car before saving."}
      </small>
    </div>
  );
}
