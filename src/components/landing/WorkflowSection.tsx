"use client";

import { useLanding } from "@/components/landing/LandingProvider";
import {
  Activity,
  Check,
  ClipboardCheck,
  LockKeyhole,
  Search,
  Truck,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Eyebrow } from "./Shared";

const workflowIcons: Record<string, LucideIcon> = {
  Activity,
  ClipboardCheck,
  LockKeyhole,
  Search,
  Truck,
  Zap,
};

export default function WorkflowSection() {
  const process = useLanding().workflow;
  const workflow = process.workflow.map(({ icon, ...item }) => ({
    ...item,
    icon: workflowIcons[icon],
  }));

  const testimonials = process.testimonials;
  return (
    <section data-section="workflow"
      className="workflow-section page-container relative z-[1]"
      data-cinematic-section
      id="workflow"
    >
      <div className="workflow-heading">
        <Eyebrow>{process.eyebrow}</Eyebrow>
        <h2>
          {process.title} <span>{process.highlight}</span>
        </h2>
        <p>{process.description}</p>
      </div>
      <div className="workflow-grid grid grid-cols-3 gap-[13px] max-[760px]:grid-cols-2 max-[520px]:grid-cols-1 max-[520px]:gap-[10px]">
        {workflow.map(({ number, title, description, note, icon: Icon }) => (
          <article key={number} className="workflow-card">
            <div className="workflow-card-head">
              <span className="step-number">{number}</span>
              <Icon size={20} />
            </div>
            <h3>{title}</h3>
            <p>{description}</p>
            <span className="workflow-note">
              <Check size={13} />
              {note}
            </span>
          </article>
        ))}
      </div>
      <div className="reviews-heading">
        <Eyebrow>{process.reviewsEyebrow}</Eyebrow>
        <h2>{process.reviewsTitle}</h2>
      </div>
      <div className="reviews-grid grid grid-cols-3 gap-[13px] max-[760px]:grid-cols-1">
        {testimonials.map(({ quote, name, role, initials }) => (
          <article className="review-card" key={name}>
            <div className="review-stars" aria-label={process.ratingLabel}>
              ★★★★★
            </div>
            <blockquote>“{quote}”</blockquote>
            <div className="review-author">
              <span className="review-avatar">{initials}</span>
              <span>
                <strong>{name}</strong>
                <small>{role}</small>
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
