"use client";

import { useLanding } from "@/components/landing/LandingProvider";
import {
  siBmw,
  siHonda,
  siHyundai,
  siKia,
  siMahindra,
  siMg,
  siRenault,
  siSkoda,
  siSuzuki,
  siTata,
  siToyota,
  siVolkswagen,
} from "simple-icons";
import { eyebrowDotClassName } from "./Shared";
import StatCounters from "./StatCounters";


const brandsIcons: Record<string, typeof siBmw> = {
  siBmw,
  siHonda,
  siHyundai,
  siKia,
  siMahindra,
  siMg,
  siRenault,
  siSkoda,
  siSuzuki,
  siTata,
  siToyota,
  siVolkswagen,
};

export default function StatsBrandsSection() {
  const network = useLanding().network;
  const stats = network.stats;
  const brands = network.brands.map(({ icon, ...item }) => ({
    ...item,
    icon: brandsIcons[icon],
  }));
  return (
    <>
      <section data-section="network"
        className="stats-section relative z-[1]"
        data-cinematic-section
        aria-label={network.statsLabel}
      >
        <div className="page-container stats-inner">
          <StatCounters>
            {stats.map(({ value, suffix, title, description }) => (
              <div className="stat" key={title}>
                <strong>
                  <span className="sr-only">
                    {value.toLocaleString("en-US")}{suffix}
                  </span>
                  <span className="stat-value" aria-hidden="true">
                    <span className="stat-value-size">{value.toLocaleString("en-US")}</span>
                    <span data-counter={value}>{value.toLocaleString("en-US")}</span>
                  </span>
                  <span aria-hidden="true">{suffix}</span>
                </strong>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            ))}
          </StatCounters>
        </div>
      </section>
      <section data-section="network"
        className="brands-section relative z-[1]"
        data-cinematic-section
        aria-label={network.brandsLabel}
      >
        <div className="page-container brands-inner">
          <div className="brands-pill">
            <p className="brands-eyebrow">
              <span className={eyebrowDotClassName} />
              {network.brandHeadline}
              <span className="brands-divider">·</span>
              {network.fitment}
            </p>
            <div
              className="brands-marquee"
              aria-label={network.brandListLabel}
            >
              <div className="brands-track">
                {[0, 1].map((repeat) => (
                  <div
                    className="brands-list"
                    key={repeat}
                    aria-hidden={repeat === 1}
                  >
                    {brands.map(({ name, icon }) => (
                      <span
                        className="brand-logo"
                        key={`${repeat}-${name}`}
                        role="img"
                        aria-label={repeat === 0 ? name : undefined}
                        title={name}
                        style={{ color: `#${icon.hex}` }}
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d={icon.path} />
                        </svg>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
