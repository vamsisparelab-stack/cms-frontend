"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import Skeleton from "@mui/material/Skeleton";
import { TopLoader } from "./TopLoader";
import { toast } from "sonner";
import type { PreviewDesign } from "@/components/landing/design";
import { SECTION_KEYS, label, type Landing, type Path } from "@/lib/cms/types";
export default function PreviewFrame({
  busy,
  landing,
  width,
  height,
  edit,
  selected,
  onSelect,
  onTheme,
  dark,
  design,
}: {
  busy: boolean;
  landing: Landing;
  width: number;
  height: number;
  edit: boolean;
  selected: string;
  onTheme: () => void;
  onSelect: (key: string, path?: Path) => void;
  dark: boolean;
  design: PreviewDesign;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const holder = useRef<HTMLDivElement>(null);

  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!loading) return;
    const timer = window.setTimeout(() => {
      setLoading(false);
      toast.error(
        "Preview is taking too long. Switch to Edit and reopen the preview to retry.",
        { id: "preview-timeout" },
      );
    }, 30000);
    return () => clearTimeout(timer);
  }, [loading]);

  const [available, setAvailable] = useState(800);
  useEffect(() => {
    const node = holder.current;
    if (!node) return;
    const observer = new ResizeObserver((entries) =>
      setAvailable(entries[0].contentRect.width - 40),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const toggleTheme = useEffectEvent(onTheme);
  const select = useEffectEvent(onSelect);
  const previewSection = (SECTION_KEYS as readonly string[]).includes(selected)
    ? selected
    : selected === "vehicle-categories"
      ? "hero"
      : undefined;
  useEffect(() => {
    const target = frame.current?.contentWindow;
    if (!target) return;
    const origin = location.origin;
    function send() {
      target?.postMessage(
        {
          type: "sparelab:draft",
          landing:
            edit && previewSection && previewSection !== "backToTop"
              ? {
                  ...landing,
                  layout: { ...landing.layout, sections: [previewSection] },
                }
              : landing,
          dark,
          design,
          edit,
        },
        origin,
      );
    }
    function receive(event: MessageEvent) {
      if (event.source !== target || event.origin !== origin) return;
      const message = event.data;
      if (message?.type === "sparelab:ready") {
        setLoading(false);
        toast.dismiss("preview-timeout");
        send();
      }
      if (message?.type === "sparelab:theme") toggleTheme();
      if (
        edit &&
        message?.type === "sparelab:select" &&
        SECTION_KEYS.includes(message.key)
      )
        select(message.key, message.path);
    }
    window.addEventListener("message", receive);
    send();
    return () => window.removeEventListener("message", receive);
  }, [landing, dark, design, edit, previewSection]);
  const scale = Math.max(0.15, Math.min(1, available / width));
  return (
    <div className="preview-canvas" ref={holder}>
      {loading && !busy && <TopLoader label="Loading preview…" />}
      <div className="viewport-label">
        {width} × {height} px{" "}
        <span>
          {Math.round(scale * 100)}% ·{" "}
          {edit && previewSection
            ? label(previewSection) + " section"
            : "Draft review"}
        </span>
      </div>
      <div
        className="frame-holder"
        style={{ position: "relative", width: width * scale, height: height * scale }}
      >
        {loading && (
          <Skeleton variant="rectangular" animation="wave"
            sx={{ position: "absolute", inset: 0, height: "100%", zIndex: 1, pointerEvents: "none" }} />
        )}
        <iframe
          ref={frame}
          title="Homepage device preview"
          src="/preview"
          sandbox="allow-scripts allow-same-origin"
          style={{
            width,
            height,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        />
      </div>
    </div>
  );
}
