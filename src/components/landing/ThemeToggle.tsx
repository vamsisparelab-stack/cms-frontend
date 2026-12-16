"use client";

import { useLanding } from "@/components/landing/LandingProvider";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export default function ThemeToggle() {
  const site = useLanding().site;
  const { theme, toggleTheme, isTransitioning } = useTheme();
  const nextTheme = theme === "dark" ? "light" : "dark";

  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={toggleTheme}
      aria-label={site.themeLabels[nextTheme]}
      aria-pressed={theme === "dark"}
      title={site.themeLabels[nextTheme]}
      disabled={isTransitioning}
    >
      <span
        className={`theme-toggle-icon${theme === "light" ? " theme-toggle-icon--active" : ""}`}
      >
        <Moon size={16} aria-hidden="true" />
      </span>
      <span
        className={`theme-toggle-icon${theme === "dark" ? " theme-toggle-icon--active" : ""}`}
      >
        <Sun size={16} aria-hidden="true" />
      </span>
    </button>
  );
}
