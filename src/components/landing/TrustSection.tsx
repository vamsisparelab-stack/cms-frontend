"use client";

import { useLanding } from "@/components/landing/LandingProvider";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  CloudCheck,
  ShieldCheck,
} from "lucide-react";
import { iconTileClassName, SectionHeading } from "./Shared";

const trustCardsIcons: Record<string, LucideIcon> = {
  ShieldCheck,
  BriefcaseBusiness,
  CloudCheck,
};

export default function TrustSection() {
  const { trust, layout } = useLanding();
  const trustCards = trust.trustCards.map(({ icon, ...item }) => ({
    ...item,
    icon: trustCardsIcons[icon],
  }));
  return (
    <section data-section="trust"
      className="trust-section page-container relative z-[1]"
      data-cinematic-section
    >
      <SectionHeading
        eyebrow={trust.eyebrow}
        title={
          <>
            {trust.title}
            <br className="desktop-break" />{" "}
            <span>{trust.highlight}</span>
          </>
        }
        description={trust.description}
      />
      <div className="trust-grid grid grid-cols-3 gap-4 max-[760px]:gap-[10px] max-[520px]:grid-cols-1">
        {trustCards.map(({ icon: Icon, tag, title, text, assurance }) => (
          <article className="trust-card" key={title}>
            <div className="trust-card-top">
              <span className={`${iconTileClassName} size-[37px]`}>
                <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <span className="card-tag">{tag}</span>
            </div>
            <h3>{title}</h3>
            <p>{text}</p>
            <div className="card-assurance">
              <Check size={14} /> {assurance}
            </div>
          </article>
        ))}
      </div>
      <div className="trust-banner">
        <p>
          <strong>{trust.bannerTitle}</strong>{" "}
          {trust.bannerDescription}
        </p>
        <a href={layout.trustHref}>
          {trust.linkLabel} <ArrowRight size={14} />
        </a>
      </div>
    </section>
  );
}
