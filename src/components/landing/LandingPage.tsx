"use client";
/* eslint-disable @next/next/no-img-element -- CMS images may come from any validated HTTPS origin. */
import { useState } from "react";
import {
  previewStyleSheet,
  type StyleOverrides,
} from "@/components/admin/StyleControls";
import { useLanding } from "./LandingProvider";
import { label, type Path } from "@/lib/cms/types";
import { safeUrl } from "@/lib/cms/validation";
export interface PreviewDesign {
  overrides?: StyleOverrides;
  brand: string;
  darkBrand: string;
  font: string;
  padding: number;
  mobilePadding: number;
  radius: number;
  headingSize: number;
  sectionBackground: string;
}
export const DEFAULT_DESIGN: PreviewDesign = {
  brand: "#176b50",
  darkBrand: "#8fe5b5",
  font: "Arial",
  padding: 72,
  mobilePadding: 40,
  radius: 18,
  headingSize: 64,
  sectionBackground: "#f0f5f1",
};
export default function LandingPage({
  edit = false,
  selected = "",
  onSelect,
  dark: forcedDark,
  design = DEFAULT_DESIGN,
}: {
  edit?: boolean;
  selected?: string;
  onSelect?: (key: string, path?: Path) => void;
  dark?: boolean;
  design?: PreviewDesign;
}) {
  const l = useLanding();
  const [dark, setDark] = useState(false);
  const [menu, setMenu] = useState(false);
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState(false);
  const [tab, setTab] = useState(0);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [cart, setCart] = useState<string[]>([]);
  const [stage, setStage] = useState(0);
  const [certificate, setCertificate] = useState(false);
  const [vehicle, setVehicle] = useState(0);
  const href = (value: string) => (safeUrl(value) ? value : "#");
  const text = (key: string, path: Path, value: React.ReactNode) => (
    <span
      data-field={JSON.stringify(path)}
      onClick={
        edit
          ? (e) => {
              e.stopPropagation();
              onSelect?.(key, path);
            }
          : undefined
      }
    >
      {value}
    </span>
  );
  const heading = (
    key: string,
    value: {
      eyebrow?: string;
      title?: string;
      highlight?: string;
      description?: string;
    },
  ) => (
    <div className="section-heading">
      <p className="eyebrow">{value.eyebrow}</p>
      <h2>
        {text(key, [key, "title"], value.title)}{" "}
        {value.highlight && (
          <em>{text(key, [key, "highlight"], value.highlight)}</em>
        )}
      </h2>
      <p>{text(key, [key, "description"], value.description)}</p>
    </div>
  );
  const section = (key: string, children: React.ReactNode, id = key) => (
    <section
      key={key}
      id={id}
      className={`landing-section ${edit && selected === key ? "is-selected" : ""}`}
      data-section={key}
      onClick={edit ? () => onSelect?.(key) : undefined}
    >
      {edit && selected === key && (
        <span className="selection-badge">{label(key)}</span>
      )}
      {children}
    </section>
  );
  const products = l.products.products.filter(
    (p) =>
      !searched ||
      [p.title, p.brand, p.part, p.compatibleVehicles]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  function render(key: string): React.ReactNode {
    switch (key) {
      case "navigation":
        return (
          <header
            key={key}
            data-section={key}
            onClick={edit ? () => onSelect?.(key) : undefined}
            className={`public-nav ${edit && selected === key ? "is-selected" : ""}`}
          >
            <a
              className="wordmark"
              href={href(l.layout.homeHref)}
              aria-label={l.site.homeLabel}
            >
              {l.site.brandName}
              <span>{l.site.brandSuffix}</span>
              <i>↗</i>
            </a>
            <button
              className="mobile-menu"
              aria-label={menu ? l.navigation.closeMenu : l.navigation.openMenu}
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              ☰
            </button>
            <nav aria-label={l.navigation.label} className={menu ? "open" : ""}>
              {l.navigation.links.map((x, i) => (
                <a key={i} href={href(x.href)}>
                  {x.label}
                </a>
              ))}
            </nav>
            <div className="nav-actions">
              <button
                onClick={() => setDark(!dark)}
                aria-label={
                  (forcedDark ?? dark)
                    ? l.site.themeLabels.light
                    : l.site.themeLabels.dark
                }
              >
                {(forcedDark ?? dark) ? "☀" : "☾"}
              </button>
              <a href={href(l.layout.signInHref)}>{l.navigation.signIn}</a>
              <a className="primary" href={href(l.layout.getStartedHref)}>
                {l.navigation.getStarted} ↗
              </a>
            </div>
          </header>
        );
      case "hero":
        return section(
          key,
          <div className="hero-grid">
            <div>
              <p className="eyebrow">
                <span className="live-dot" /> {l.hero.eyebrow} ·{" "}
                {l.hero.certification}
              </p>
              <h1>
                {text(key, ["hero", "title"], l.hero.title)}{" "}
                <em>{text(key, ["hero", "highlight"], l.hero.highlight)}</em>
              </h1>
              <p className="hero-description">
                {text(key, ["hero", "description"], l.hero.description)}
              </p>
              <div className="button-row">
                <a className="primary" href={href(l.layout.servicesHref)}>
                  {l.hero.servicesLabel} ↗
                </a>
                <a className="secondary" href={href(l.layout.garageHref)}>
                  {l.hero.garageLabel} →
                </a>
              </div>
              <div className="benefit-row">
                {l.hero.benefits.map((b, i) => (
                  <div key={i}>
                    <span>✓</span>
                    <strong>{b.title}</strong>
                    <small>{b.detail}</small>
                  </div>
                ))}
              </div>
            </div>
            <div className="vehicle-scene">
              <div className="scene-grid" />
              <div className="scene-label">
                <span className="live-dot" /> {l.site.tagline}
              </div>
              <img
                className="hero-vehicle"
                src="/vehicle.png"
                alt={
                  l["vehicle-categories"].categories[vehicle]?.title ||
                  l.site.vehicleUnavailable
                }
              />
              <div className="vehicle-chip">✓ {l.network.fitment}</div>
              <div className="vehicle-options">
                {l["vehicle-categories"].categories.map((c, i) => (
                  <button
                    key={c.id}
                    aria-pressed={vehicle === i}
                    className={vehicle === i ? "active" : ""}
                    onClick={() => {
                      setVehicle(i);
                      if (edit)
                        onSelect?.("vehicle-categories", [
                          "vehicle-categories",
                          "categories",
                          i,
                        ]);
                    }}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <p className="scene-caption">
                {l["vehicle-categories"].categories[vehicle]?.description}
              </p>
            </div>
          </div>,
        );
      case "network":
        return section(
          key,
          <>
            <div className="stat-grid" aria-label={l.network.statsLabel}>
              {l.network.stats.map((s, i) => (
                <div key={i}>
                  <strong>
                    {s.value.toLocaleString()}
                    {s.suffix}
                  </strong>
                  <h3>{s.title}</h3>
                  <p>{s.description}</p>
                </div>
              ))}
            </div>
            <p className="eyebrow centered">{l.network.brandHeadline}</p>
            <div className="brands" aria-label={l.network.brandListLabel}>
              {l.network.brands.map((b, i) => (
                <span key={i}>{b.name}</span>
              ))}
            </div>
          </>,
        );
      case "trust":
        return section(
          key,
          <>
            {heading(key, l.trust)}
            <div className="card-grid">
              {l.trust.trustCards.map((c, i) => (
                <article className="info-card" key={i}>
                  <span className="icon-tile">◈</span>
                  <small>{c.tag}</small>
                  <h3>{c.title}</h3>
                  <p>{c.text}</p>
                  <strong className="green">✓ {c.assurance}</strong>
                </article>
              ))}
            </div>
            <div className="trust-banner">
              <div>
                <strong>{l.trust.bannerTitle}</strong>
                <p>{l.trust.bannerDescription}</p>
              </div>
              <a href={href(l.layout.trustHref)}>{l.trust.linkLabel} ↗</a>
            </div>
          </>,
        );
      case "search":
        return section(
          key,
          <div className="search-panel">
            <p className="eyebrow">{l.search.inputLabel}</p>
            <div
              className="search-tabs"
              role="tablist"
              aria-label={l.search.tabListLabel}
            >
              {l.search.searchTabs.map((s, i) => (
                <button
                  role="tab"
                  aria-selected={tab === i}
                  className={tab === i ? "active" : ""}
                  key={s.id}
                  onClick={() => setTab(i)}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSearched(true);
              }}
            >
              <input
                aria-label={l.search.inputLabel}
                placeholder={l.search.searchTabs[tab]?.placeholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button className="primary">{l.search.submitLabel} ↗</button>
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setSearched(false);
                  }}
                >
                  {l.search.clearLabel}
                </button>
              )}
            </form>
            <div className="quick-filters">
              <span>{l.search.filtersLabel}</span>
              {l.search.quickFilters.map((f) => (
                <button
                  key={f}
                  onClick={() => {
                    setQuery(f);
                    setSearched(true);
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
            <p role="status">
              {searched
                ? l.search.resultsMessage.replace("{query}", query)
                : l.search.emptyMessage}
            </p>
            <small>
              Preview search uses the homepage showcase; no inventory service is
              connected.
            </small>
            <a href={href(l.layout.searchHref)}>{l.search.requestLabel} →</a>
          </div>,
          "services",
        );
      case "products":
        return section(
          key,
          <>
            {heading(key, l.products)}
            <a className="section-link" href={href(l.layout.catalogHref)}>
              {l.products.catalogLabel} ↗
            </a>
            <div className="product-grid">
              {products.map((p) => {
                const i = l.products.products.indexOf(p);
                return (
                  <article
                    className="product-card"
                    key={p.part}
                    onClick={
                      edit
                        ? (e) => {
                            e.stopPropagation();
                            onSelect?.("products", ["products", "products", i]);
                          }
                        : undefined
                    }
                  >
                    <div className="product-photo">
                      <span className="pill">{p.type}</span>
                      <picture>
                        <source
                          srcSet={
                            safeUrl(p.webpImage, true) ? p.webpImage : undefined
                          }
                          type="image/webp"
                        />
                        <img
                          src={safeUrl(p.image, true) ? p.image : undefined}
                          alt={p.title}
                          loading="lazy"
                        />
                      </picture>
                    </div>
                    <div className="product-body">
                      <small>
                        {p.brand} · {p.warranty}
                      </small>
                      <h3>
                        {text(
                          key,
                          ["products", "products", i, "title"],
                          p.title,
                        )}
                      </h3>
                      <p className="muted">
                        {l.products.partNumberLabel}: {p.part}
                      </p>
                      <p className="fitment">
                        {l.products.fitLabel}: {p.compatibleVehicles}{" "}
                        {"fitmentDetails" in p ? p.fitmentDetails : ""}
                      </p>
                      <p className="stock">● {l.products.stockLabel}</p>
                      <div className="price-row">
                        <strong>
                          {text(
                            key,
                            ["products", "products", i, "price"],
                            p.price,
                          )}
                        </strong>
                        <small>{l.products.eachLabel}</small>
                      </div>
                      <p className="muted">
                        {p.cheaperName} {p.cheaperPrice} ·{" "}
                        {l.products.savingsLabel} {p.savings}
                      </p>
                      <div className="quantity-row">
                        <button
                          aria-label={l.products.decreaseQuantity.replace(
                            "{part}",
                            p.partName,
                          )}
                          onClick={() =>
                            setQuantities({
                              ...quantities,
                              [p.part]: Math.max(
                                1,
                                (quantities[p.part] || 1) - 1,
                              ),
                            })
                          }
                        >
                          −
                        </button>
                        <output
                          aria-label={l.products.quantityOutput.replace(
                            "{part}",
                            p.partName,
                          )}
                        >
                          {quantities[p.part] || 1}
                        </output>
                        <button
                          aria-label={l.products.increaseQuantity.replace(
                            "{part}",
                            p.partName,
                          )}
                          onClick={() =>
                            setQuantities({
                              ...quantities,
                              [p.part]: Math.min(
                                1e9,
                                (quantities[p.part] || 1) + 1,
                              ),
                            })
                          }
                        >
                          +
                        </button>
                        <button
                          className="add-button"
                          aria-pressed={cart.includes(p.part)}
                          onClick={() =>
                            setCart(
                              cart.includes(p.part)
                                ? cart.filter((x) => x !== p.part)
                                : [...cart, p.part],
                            )
                          }
                        >
                          {cart.includes(p.part)
                            ? l.products.addedLabel
                            : l.products.addLabel}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            {!products.length && (
              <p role="status">No showcase matches. {l.search.requestLabel}</p>
            )}
            {cart.length > 0 && (
              <p role="status">
                {cart.length} showcase items selected locally. This is a
                demonstration; no order has been placed.
              </p>
            )}
          </>,
          "featured",
        );
      case "oe-promise":
        return section(
          key,
          <div className="promise-grid">
            <div className="promise-art">
              <div className="seal">
                OE<span>GENUINE BY DESIGN</span>
              </div>
            </div>
            <div>
              <p className="eyebrow">{l["oe-promise"].eyebrow}</p>
              <h2>
                {l["oe-promise"].title}
                <em>{l["oe-promise"].titleSuffix}</em>
              </h2>
              <h3>{l["oe-promise"].subtitle}</h3>
              <p>
                {l["oe-promise"].description}{" "}
                <strong>{l["oe-promise"].emphasis}</strong>
                {l["oe-promise"].descriptionSuffix}
              </p>
              <ul className="check-list">
                {l["oe-promise"].points.map((p) => (
                  <li key={p}>✓ {p}</li>
                ))}
              </ul>
            </div>
          </div>,
          "about",
        );
      case "workflow":
        return section(
          key,
          <>
            {heading(key, l.workflow)}
            <div className="workflow-grid">
              {l.workflow.workflow.map((s, i) => (
                <article key={i}>
                  <span className="step-number">{s.number}</span>
                  <h3>{s.title}</h3>
                  <p>{s.description}</p>
                  <small className="green">{s.note}</small>
                </article>
              ))}
            </div>
            <div className="review-heading">
              <p className="eyebrow">{l.workflow.reviewsEyebrow}</p>
              <h2>{l.workflow.reviewsTitle}</h2>
            </div>
            <div className="card-grid">
              {l.workflow.testimonials.map((t, i) => (
                <article className="info-card" key={i}>
                  <span className="stars" aria-label={l.workflow.ratingLabel}>
                    ★★★★★
                  </span>
                  <blockquote>“{t.quote}”</blockquote>
                  <strong>{t.name}</strong>
                  <p>{t.role}</p>
                </article>
              ))}
            </div>
          </>,
        );
      case "telemetry": {
        const stages = Object.values(l.telemetry.enquiryStages);
        return section(
          key,
          <>
            {heading("site", l.site.telemetryHeading)}
            <p className="demo-label">
              Interactive demonstration · no live order or tracking service
            </p>
            <div className="telemetry-grid">
              <article className="info-card">
                <div className="vendor-row">
                  <span className="avatar">{l.telemetry.vendorInitials}</span>
                  <div>
                    <h3>{l.telemetry.vendorName}</h3>
                    <small>{l.telemetry.vendorDescription}</small>
                  </div>
                  <span className="pill">{l.telemetry.encryptionLabel}</span>
                </div>
                <h3>{l.telemetry.cartTitle}</h3>
                {l.telemetry.requestedParts.map((p, i) => (
                  <div className="line-item" key={i}>
                    <span>{p.partName}</span>
                    <span>
                      {p.quantity} {p.unit}
                    </span>
                  </div>
                ))}
                <div className="quote-box">
                  <small>{l.telemetry.totalLabel}</small>
                  <strong>{l.telemetry.price}</strong>
                  <span>{l.telemetry.taxLabel}</span>
                </div>
                <button
                  className="primary"
                  disabled={stage === 3}
                  onClick={() => setStage(Math.min(3, stage + 1))}
                >
                  {stage === 0
                    ? l.telemetry.sendLabel
                    : stage === 1
                      ? l.telemetry.acceptLabel
                      : stage === 2
                        ? l.telemetry.trackingTitle
                        : l.telemetry.completeLabel}
                </button>
              </article>
              <article className="info-card">
                <p className="eyebrow">{l.telemetry.enquiryNumber}</p>
                <h3>{l.telemetry.trackingTitle}</h3>
                <ol className="tracking-list">
                  {stages.map((s, i) => (
                    <li key={i} className={i <= stage ? "complete" : ""}>
                      <span>{i < stage ? "✓" : i + 1}</span>
                      <div>
                        <strong>{s.title}</strong>
                        <p>{s.description}</p>
                        <small>
                          {i < stage
                            ? l.telemetry.completeLabel
                            : i === stage
                              ? l.telemetry.progressLabel
                              : l.telemetry.upcomingLabel}
                        </small>
                      </div>
                    </li>
                  ))}
                </ol>
                <button onClick={() => setCertificate(true)}>
                  {l.telemetry.certificateLink} ↗
                </button>
              </article>
            </div>
            {certificate && (
              <div className="modal-backdrop">
                <section
                  role="dialog"
                  aria-modal="true"
                  aria-label={l.telemetry.certificateTitle}
                  className="confirm-dialog"
                >
                  <h2>{l.telemetry.certificateTitle}</h2>
                  <p>{l.telemetry.certificateDescription}</p>
                  <p>{l.telemetry.certificateReference}</p>
                  <ul>
                    {l.telemetry.certificateChecks.map((c) => (
                      <li key={c}>✓ {c}</li>
                    ))}
                  </ul>
                  <button
                    autoFocus
                    className="primary"
                    onClick={() => setCertificate(false)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") setCertificate(false);
                    }}
                  >
                    {l.telemetry.closeLabel}
                  </button>
                </section>
              </div>
            )}
          </>,
        );
      }
      case "categories":
        return section(
          key,
          <>
            {heading(key, l.categories)}
            <div className="category-grid">
              {l.categories.categories.map((c, i) => (
                <a
                  className="category-card"
                  key={i}
                  href={href(c.href || "#featured")}
                  onClick={
                    edit
                      ? (e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onSelect?.("categories", [
                            "categories",
                            "categories",
                            i,
                          ]);
                        }
                      : undefined
                  }
                >
                  <span className="icon-tile">
                    {(
                      {
                        Cog: "⚙",
                        Disc3: "◎",
                        Lightbulb: "☼",
                        Car: "▰",
                      } as Record<string, string>
                    )[c.icon] || "◈"}
                  </span>
                  <h3>{c.title}</h3>
                  <p>{c.count}</p>
                  <span className="category-arrow">↗</span>
                </a>
              ))}
            </div>
          </>,
        );
      case "footer":
        return (
          <footer
            key={key}
            id="footer"
            data-section={key}
            className={`public-footer ${edit && selected === key ? "is-selected" : ""}`}
            onClick={edit ? () => onSelect?.(key) : undefined}
          >
            <div id="vendors" className="vendor-pitch">
              <div>
                <p className="eyebrow">{l.footer.vendorLabel}</p>
                <h2>
                  {l.footer.vendorTitle}
                  <em>{l.footer.vendorHighlight}</em>
                </h2>
                <p>{l.footer.vendorIntro}</p>
                <a className="primary" href={href(l.footer.registrationHref)}>
                  {l.footer.onboardingTitle} ↗
                </a>
                <p>
                  {l.footer.contactPrompt}{" "}
                  <a href={href(l.footer.emailHref)}>{l.footer.email}</a>
                </p>
              </div>
              <div>
                <ul className="check-list">
                  {l.footer.benefits.map((b) => (
                    <li key={b}>✓ {b}</li>
                  ))}
                </ul>
                {l.footer.onboarding.map((o, i) => (
                  <div className="onboarding" key={i}>
                    <strong>
                      {i + 1}. {o.title}
                    </strong>
                    <p>{o.description}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="footer-links">
              <div>
                <a href={href(l.layout.homeHref)} className="wordmark">
                  {l.site.brandName}
                  <span>{l.site.brandSuffix}</span>
                </a>
                <p>{l.footer.brandDescription}</p>
                <small>{l.footer.brandBadge}</small>
              </div>
              {l.footer.columns.map((c, i) => (
                <div key={i}>
                  <h3>{c.title}</h3>
                  {c.links.map((x, j) => (
                    <a key={j} href={href(x.href)}>
                      {x.label}
                    </a>
                  ))}
                </div>
              ))}
            </div>
            <div className="footer-assurances">
              <span>✓ {l.footer.verified}</span>
              <span>◈ {l.footer.secure}</span>
              <span>✓ {l.footer.quality}</span>
            </div>
            <div className="footer-bottom">
              <small>{l.footer.copyright}</small>
              <div>
                {l.footer.legalLinks.map((x, i) => (
                  <a key={i} href={href(x.href)}>
                    {x.label}
                  </a>
                ))}
              </div>
            </div>
          </footer>
        );
      case "backToTop":
        return (
          <a
            key={key}
            href="#top"
            className="back-to-top"
            aria-label={l.site.backToTop}
          >
            ↑
          </a>
        );
      default:
        return null;
    }
  }
  return (
    <div
      id="top"
      className={`landing-root ${(forcedDark ?? dark) ? "dark" : ""} ${edit ? "editing" : ""}`}
      style={
        {
          "--brand": (forcedDark ?? dark) ? design.darkBrand : design.brand,
          "--section-padding": `${design.padding}px`,
          "--mobile-padding": `${design.mobilePadding}px`,
          "--card-radius": `${design.radius}px`,
          "--hero-size": `${design.headingSize}px`,
          "--section-alt": design.sectionBackground,
          fontFamily: design.font,
        } as React.CSSProperties
      }
      onClickCapture={
        edit
          ? (e) => {
              const target = e.target as HTMLElement;
              if (target.closest("a,button,input,form")) {
                e.preventDefault();
                e.stopPropagation();
                const sectionEl = target.closest("[data-section]");
                if (sectionEl)
                  onSelect?.(sectionEl.getAttribute("data-section") || "hero");
              }
            }
          : undefined
      }
      onKeyDownCapture={
        edit
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
              }
            }
          : undefined
      }
    >
      {l.layout.sections.map(render)}
      {design.overrides && <style>{previewStyleSheet(design.overrides)}</style>}
    </div>
  );
}
