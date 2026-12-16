"use client";

import { useLanding } from "@/components/landing/LandingProvider";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  LockKeyhole,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { Wordmark } from "./Shared";

export default function ConversionFooter() {
  const footer = useLanding().footer;
  return (
    <>
      <section data-section="footer"
        className="conversion-section page-container relative z-[1] grid grid-cols-1 gap-[15px] pb-[74px] max-[760px]:pb-[55px] max-[520px]:gap-[10px]"
        data-cinematic-section
      >
        <article
          className="conversion-card conversion-card--vendor"
          id="vendors"
        >
          <div className="conversion-orb" />
          <div className="conversion-content">
            <div className="vendor-layout grid grid-cols-[minmax(0,1.45fr)_minmax(280px,0.55fr)] items-stretch gap-[clamp(28px,5vw,64px)] max-[760px]:grid-cols-1 max-[760px]:gap-6">
              <div className="vendor-main">
                <span className="conversion-label">
                  <Wrench size={15} /> {footer.vendorLabel}
                </span>
                <h2>
                  {footer.vendorTitle}
                  <br />{" "}
                  {footer.vendorHighlight}
                </h2>
                <p className="vendor-intro">{footer.vendorIntro}</p>
                <ul className="vendor-benefits grid max-w-[700px] grid-cols-2 gap-x-[22px] gap-y-[10px] mt-6 mb-[17px] max-[520px]:grid-cols-1 max-[520px]:gap-y-[7px]">
                  {footer.benefits.map((benefit) => (
                    <li key={benefit}>
                      <Check size={14} /> {benefit}
                    </li>
                  ))}
                </ul>
              </div>
              <aside className="vendor-onboarding-panel">
                <h3 className="vendor-onboarding-title">
                  {footer.onboardingTitle}
                </h3>
                <ol className="vendor-onboarding">
                  {footer.onboarding.map(({ title, description }, index) => (
                    <li key={title}>
                      <span>{index + 1}</span>
                      <div>
                        <strong>{title}</strong>
                        <small>{description}</small>
                      </div>
                    </li>
                  ))}
                </ol>
                <a
                  href={footer.registrationHref}
                  className="button button--primary"
                  target="_blank"
                  rel="noreferrer"
                >
                  {footer.onboardingTitle} <ArrowRight size={16} />
                </a>
                <p className="vendor-contact">
                  {footer.contactPrompt}{" "}
                  <a href={footer.emailHref}>{footer.email}</a>
                </p>
              </aside>
            </div>
          </div>
        </article>
      </section>
      <footer data-section="footer" className="site-footer" id="footer">
        <div className="page-container footer-inner">
          <div className="footer-main grid grid-cols-[1.7fr_repeat(4,1fr)] gap-[30px] pb-[28px] max-[1050px]:gap-[19px] max-[760px]:grid-cols-[1.5fr_repeat(2,1fr)] max-[760px]:gap-y-6 max-[520px]:grid-cols-2 max-[520px]:gap-x-[15px] max-[520px]:gap-y-[23px]">
            <div className="footer-brand max-[760px]:col-span-3 max-[520px]:col-span-2">
              <Wordmark footer />
              <p>{footer.brandDescription}</p>
              <span>
                <BadgeCheck size={15} /> {footer.brandBadge}
              </span>
            </div>
            {footer.columns.map(({ title, links }) => (
              <div className="footer-column" key={title}>
                <h3>{title}</h3>
                {links.map(({ href, label }) => (
                  <a href={href} key={label}>{label}</a>
                ))}
              </div>
            ))}
          </div>
          <div className="footer-compliance">
            <span>
              <ShieldCheck size={15} /> {footer.verified}
            </span>
            <span>
              <LockKeyhole size={14} /> {footer.secure}
            </span>
            <span>
              <BadgeCheck size={15} /> {footer.quality}
            </span>
          </div>
          <div className="footer-bottom">
            <span>{footer.copyright}</span>
            <div>
              {footer.legalLinks.map(({ href, label }) => (
                <a href={href} key={label}>{label}</a>
              ))}
            </div>
            <span className="footer-made">
              {footer.signoff} <span>✳</span>
            </span>
          </div>
        </div>
      </footer>
    </>
  );
}
