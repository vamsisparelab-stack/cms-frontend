"use client";

import { useMemo, useSyncExternalStore } from "react";
import { createTheme, ThemeProvider, useTheme } from "@mui/material/styles";
import { CircleCheck, CircleAlert, Info, Moon, Sun, X } from "lucide-react";
import { Toaster } from "sonner";

const key = "sparelab-cms-theme";
const query = "(prefers-color-scheme: dark)";
type Mode = "light" | "dark";
let preference: Mode | undefined;

function currentMode(): Mode {
  if (preference) return preference;
  try {
    const saved = localStorage.getItem(key);
    if (saved === "light" || saved === "dark") return saved;
  } catch { /* Storage may be disabled. */ }
  return window.matchMedia(query).matches ? "dark" : "light";
}

function subscribe(update: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", update);
  window.addEventListener(key, update);
  window.addEventListener("storage", update);
  return () => {
    media.removeEventListener("change", update);
    window.removeEventListener(key, update);
    window.removeEventListener("storage", update);
  };
}

export function CmsThemeToggle() {
  const dark = useTheme().palette.mode === "dark";
  const next = dark ? "light" : "dark";
  const label = `Switch CMS to ${next} mode`;
  return (
    <button type="button" className="icon-action cms-theme-toggle"
      aria-label={label} title={label}
      onClick={() => {
        try {
          localStorage.setItem(key, next);
          preference = undefined;
        } catch {
          preference = next;
        }
        window.dispatchEvent(new Event(key));
      }}>
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

export default function CmsTheme({ children }: { children: React.ReactNode }) {
  const mode = useSyncExternalStore(subscribe, currentMode, () => "light" as const);
  const theme = useMemo(() => createTheme({
    palette: { mode, secondary: { main: mode === "dark" ? "#bfa7ff" : "#6938ce" } },
    typography: { fontFamily: '"Inter Variable", system-ui, sans-serif' },
  }), [mode]);
  return (
    <ThemeProvider theme={theme}>
      <div className="cms-shell" data-mode={mode}>
        {children}
        <Toaster
          position="bottom-right"
          closeButton
          richColors
          theme={mode}
          duration={5000}
          visibleToasts={3}
          icons={{
            success: <CircleCheck size={18} />,
            error: <CircleAlert size={18} />,
            info: <Info size={18} />,
            close: <X size={14} />,
          }}
        />
      </div>
    </ThemeProvider>
  );
}
