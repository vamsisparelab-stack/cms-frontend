"use client";

import { useLanding } from "@/components/landing/LandingProvider";
import { CheckCircle2 } from "lucide-react";
import { Eyebrow } from "./Shared";

export default function OEPromiseSection() {
  const oePromise = useLanding()["oe-promise"];
  return (
    <section data-section="oe-promise"
      className="oe-promise-section page-container relative z-[1]"
      data-cinematic-section
      id="about"
    >
      <div className="oe-promise-card" data-oe-promise>
        <div className="oe-promise-copy">
          <Eyebrow className="mb-2.5">{oePromise.eyebrow}</Eyebrow>
          <h1>
            <strong className="font-bold">{oePromise.title}</strong>{oePromise.titleSuffix}
          </h1>
          <h3 className="oe-promise-subtitle">{oePromise.subtitle}</h3>
          <p>
            {oePromise.description}{" "}
            <strong>{oePromise.emphasis}</strong>
            {oePromise.descriptionSuffix}
          </p>
        </div>
        <ul className="oe-promise-points">
          {oePromise.points.map((point) => (
            <li key={point}>
              <CheckCircle2 size={17} /> {point}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
