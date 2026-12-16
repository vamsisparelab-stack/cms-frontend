"use client";

import { useLanding } from "@/components/landing/LandingProvider";
export function LoadingIndicator({ label }: { label: string }) {
  return (
    <div role="status" className="loading-indicator">
      <span className="loading-indicator__spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function VehicleLoading({ pending = true }: { pending?: boolean }) {
  const site = useLanding().site;
  return (
    <>
      <div className="vehicle-stage__loading loading-placeholder" aria-hidden="true" />
      {pending && (
        <div className="vehicle-stage__status">
          <LoadingIndicator label={site.vehicleLoading} />
        </div>
      )}
    </>
  );
}
