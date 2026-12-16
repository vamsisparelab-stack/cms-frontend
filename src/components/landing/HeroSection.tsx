"use client";

import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Zap,
} from "lucide-react";
import HoldingVehicleStage from "@/components/landing/holding/HoldingVehicleStage";

import { useLanding } from "./LandingProvider";

const icons: Record<string, typeof Zap> = { ShieldCheck, Zap, CheckCircle2 };

export default function HeroSection() {
  const { hero, layout } = useLanding();
  return (
    <section data-section="hero"
      className="hero page-container relative z-[1] grid min-h-[558px] grid-cols-[1.06fr_0.94fr] items-center gap-[clamp(35px,6vw,76px)] pt-[70px] pb-[66px] max-[1050px]:grid-cols-[1fr_0.9fr] max-[1050px]:gap-8 max-[1050px]:py-[57px] min-[1500px]:pt-[82px] min-[1500px]:pb-[76px] max-[760px]:min-h-[auto] max-[760px]:grid-cols-1 max-[760px]:gap-[35px] max-[760px]:pt-[47px] max-[760px]:pb-[46px] max-[520px]:gap-[27px] max-[520px]:pt-[38px] max-[520px]:pb-[37px]"
      data-cinematic-section
    >
      <div className="hero-copy relative z-[1]">
        <div className="hero-eyebrow">
          <span className="live-dot" />
          {hero.eyebrow} <span className="eyebrow-divider">•</span> {hero.certification}
        </div>
        <h1>
          {hero.title}
          <br />
          <span>{hero.highlight}</span>
        </h1>
        <p className="hero-description">
          {hero.description}
        </p>
        <div className="mt-[25px] flex flex-wrap gap-[11px] max-[520px]:mt-5">
          <a href={layout.servicesHref} className="button button--primary button--large">
            {hero.servicesLabel} <ArrowRight size={17} />
          </a>
          <a href={layout.garageHref} className="button button--outline button--large">
            <MapPin size={17} /> {hero.garageLabel}
          </a>
        </div>
        <div className="value-props">
          {hero.benefits.map(({ icon, title, detail }) => {
            const Icon = icons[icon];
            return (
              <div className="value-prop" key={title}>
                <span className="value-icon"><Icon size={17} /></span>
                <span>{title}<strong>{detail}</strong></span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="hero-car-display min-w-0">
        <HoldingVehicleStage />
      </div>
    </section>
  );
}
