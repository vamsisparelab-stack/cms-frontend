"use client";

import { useLanding } from "@/components/landing/LandingProvider";
import dynamic from "next/dynamic";
import { useRef } from "react";
import { LoadingIndicator } from "./LoadingIndicator";
import { useViewport } from "./useViewport";

function TelemetrySkeleton() {
  return (
    <div className="telemetry-skeleton" aria-hidden="true">
      {[0, 1].map((card) => (
        <div className="interface-card telemetry-skeleton__card" key={card}>
          <div className="loading-placeholder h-8 w-2/5 rounded-md" />
          <div className="loading-placeholder h-16 rounded-lg" />
          <div className="loading-placeholder h-16 rounded-lg" />
          <div className="loading-placeholder h-8 w-3/5 rounded-md" />
        </div>
      ))}
    </div>
  );
}

const TelemetryPanel = dynamic(() => import("./TelemetrySection"), {
  ssr: false,
  loading: TelemetryLoading,
});

function TelemetryLoading() {
  const site = useLanding().site;
  return (
    <div className="relative">
      <TelemetrySkeleton />
      <div className="absolute inset-0 grid place-items-center">
        <LoadingIndicator label={site.telemetryLoading} />
      </div>
    </div>
  );
}

export default function DeferredTelemetry() {
  const ref = useRef<HTMLDivElement>(null);
  const nearViewport = useViewport(ref, { rootMargin: "320px 0px", once: true });

  return (
    <div ref={ref}>
      {nearViewport ? <TelemetryPanel /> : <TelemetrySkeleton />}
    </div>
  );
}
