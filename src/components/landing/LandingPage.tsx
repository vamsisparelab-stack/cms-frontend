"use client";

import { Fragment, type ReactNode } from "react";
import { useLanding } from "@/components/landing/LandingProvider";
import CategoriesSection from "@/components/landing/CategoriesSection";
import BackToTop from "@/components/landing/BackToTop";
import ConversionFooter from "@/components/landing/ConversionFooter";
import Header from "@/components/landing/Header";
import HeroSection from "@/components/landing/HeroSection";
import OEPromiseSection from "@/components/landing/OEPromiseSection";
import ProductsSection from "@/components/landing/ProductsSection";
import DeferredScrollTransitions from "@/components/landing/DeferredScrollTransitions";
import SearchSection from "@/components/landing/SearchSection";
import StatsBrandsSection from "@/components/landing/StatsBrandsSection";
import DeferredTelemetry from "@/components/landing/DeferredTelemetry";
import TrustSection from "@/components/landing/TrustSection";
import WorkflowSection from "@/components/landing/WorkflowSection";
import { SectionHeading } from "@/components/landing/Shared";

export default function SpareLabLandingPage() {
  const landing = useLanding();
  const sections: Record<string, ReactNode> = {
    navigation: <Header />,
    hero: <HeroSection />,
    network: <StatsBrandsSection />,
    trust: <TrustSection />,
    search: <SearchSection />,
    products: <ProductsSection />,
    "oe-promise": <OEPromiseSection />,
    workflow: <WorkflowSection />,
    telemetry: (
      <section data-section="telemetry" className="telemetry-section page-container relative z-[1]" data-cinematic-section>
        <SectionHeading {...landing.site.telemetryHeading} />
        <DeferredTelemetry />
      </section>
    ),
    categories: <CategoriesSection />,
    footer: <ConversionFooter />,
    backToTop: <BackToTop />,
  };

  return (
    <>
      <DeferredScrollTransitions key={landing.layout.sections.join(",")} />
      <div className="page-backdrop" aria-hidden="true" />
      <main id="top" className="relative z-[1]">
        {landing.layout.sections.map(name => (
          <Fragment key={name}>{sections[name]}</Fragment>
        ))}
      </main>
    </>
  );
}
