"use client";

import { type CSSProperties, useState, useMemo, useSyncExternalStore } from "react";
import { createTheme, ThemeProvider, useTheme } from "@mui/material/styles";
import { Popover, Button } from "@mui/material";
import { Moon, Palette, Sun } from "lucide-react";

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

const accents = ["#693cdd", "#1555bd", "#096747", "#ae2051", "#92400e", "#096567"];
const fallback: Partial<Record<Mode, string>> = {};

function readAccent(mode: Mode) {
  if (fallback[mode] !== undefined) return fallback[mode];
  try {
    const color = localStorage.getItem(key + "-" + mode);
    if (color && /^#[a-f0-9]{6}$/i.test(color)) return color;
  } catch { /* Storage may be disabled. */ }
  return "";
}

function saveAccent(mode: Mode, color: string) {
  const name = key + "-" + mode;
  try {
    if (color) localStorage.setItem(name, color);
    else localStorage.removeItem(name);
    delete fallback[mode];
  } catch {
    fallback[mode] = color;
  }
  window.dispatchEvent(new Event(key));
}

export function AdminColors() {
  const mode = useTheme().palette.mode;
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const color = useSyncExternalStore(subscribe, () => readAccent(mode), () => "");
  const active = color || (mode === "dark" ? "#7042d9" : accents[0]);
  return <>
    <button type="button" className="icon-action" aria-label="Admin colors"
      title="Admin colors" aria-expanded={!!anchor} aria-haspopup="dialog"
      onClick={event => setAnchor(event.currentTarget)}>
      <Palette size={18} />
    </button>
    <Popover open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)}
      anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      transformOrigin={{ vertical: "top", horizontal: "right" }}
      slotProps={{ paper: { role: "dialog", "aria-label": "Admin colors",
        sx: { p: 2, mt: 1, borderRadius: 3, width: 260 } } }}>
      <strong>Admin colors</strong>
      <p style={{ fontSize: 13 }}>Saved for {mode} mode on this browser. Your landing page stays unchanged.</p>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
        {accents.map(value => <button key={value} type="button" aria-label={"Use " + value}
          aria-pressed={active === value} onClick={() => saveAccent(mode, value)}
          style={{ background: value, border: 0, borderRadius: "50%", width: 28, height: 28,
            cursor: "pointer", outlineOffset: 2, outline: active === value ? "2px solid currentColor" : undefined }} />)}
      </div>
      <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
        Accent <input type="color" value={active} onChange={e => saveAccent(mode, e.target.value)} />
        <code>{active}</code>
      </label>
      <Button onClick={() => saveAccent(mode, "")} sx={{ mt: 1 }}>Reset to default</Button>
    </Popover>
  </>;
}

export function CmsThemeToggle() {
  const dark = useTheme().palette.mode === "dark";
  const next = dark ? "light" : "dark";
  const label = `Switch CMS to ${next} mode`;
  return (
    <button type="button" id="toolbar-theme" className="icon-action cms-theme-toggle"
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
  const accent = useSyncExternalStore(subscribe, () => readAccent(mode), () => "");
  const theme = useMemo(() => createTheme({
    palette: { mode, contrastThreshold: 4.5, secondary: { main: accent || (mode === "dark" ? "#bfa7ff" : "#6938ce") } },
    typography: { fontFamily: '"Inter Variable", system-ui, sans-serif' },
  }), [mode, accent]);
  return (
    <ThemeProvider theme={theme}>
      <div className="cms-shell" data-mode={mode} data-custom-accent={accent || undefined}
        style={accent ? { "--chosen": accent, "--on-chosen": theme.palette.getContrastText(accent) } as CSSProperties : undefined}>
        {children}
      </div>
    </ThemeProvider>
  );
}
