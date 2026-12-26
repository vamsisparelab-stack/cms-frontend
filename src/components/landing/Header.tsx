"use client";

import { useLanding } from "@/components/landing/LandingProvider";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useRef, useState } from "react";
import ThemeToggle from "@/components/landing/ThemeToggle";
import { Wordmark } from "./Shared";

export default function Header() {
  const { navigation, layout, navigationStyle } = useLanding();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  return (
    <header data-section="navigation"
      className="site-header"
      data-navigation-style={navigationStyle ?? "pill"}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !menuOpen) return;
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }}
    >
      <div className="nav-shell">
        <Wordmark />
        <button
          ref={menuButtonRef}
          type="button"
          className="mobile-menu-button"
          aria-label={menuOpen ? navigation.closeMenu : navigation.openMenu}
          aria-expanded={menuOpen}
          aria-controls="main-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <nav
          id="main-navigation"
          className={`main-nav${menuOpen ? " main-nav--open" : ""}`}
          aria-label={navigation.label}
        >
          {navigation.links.map(({ href, label }, index) => (
            <a href={href || undefined} key={index} onClick={() => setMenuOpen(false)}>
              {label}
            </a>
          ))}
        </nav>
        <div className="nav-actions flex items-center gap-[22px] max-[760px]:gap-3 max-[520px]:gap-[9px]">
          <a className="sign-in" href={layout.signInHref}>
            {navigation.signIn}
          </a>
          <a className="button button--primary button--nav" href={layout.getStartedHref}>
            {navigation.getStarted}{" "}
            <span className="grid size-[22px] place-items-center rounded-full bg-white/22 text-[13px]">
              <ArrowUpRight size={14} aria-hidden="true" />
            </span>
          </a>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
