"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LandingProvider } from "@/components/landing/LandingProvider";
import LandingPage, {
  type PreviewDesign,
} from "@/components/landing/LandingPage";
import { SECTION_KEYS, label, type Landing, type Path } from "@/lib/cms/types";
export default function PreviewFrame({
  landing,
  width,
  height,
  edit,
  selected,
  onSelect,
  dark,
  design,
}: {
  landing: Landing;
  width: number;
  height: number;
  edit: boolean;
  selected: string;
  onSelect: (key: string, path?: Path) => void;
  dark: boolean;
  design: PreviewDesign;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const [mount, setMount] = useState<HTMLElement | null>(null);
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
  function ready() {
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    doc.head
      .querySelectorAll("[data-preview-style]")
      .forEach((n) => n.remove());
    document.querySelectorAll('style,link[rel="stylesheet"]').forEach((n) => {
      const clone = n.cloneNode(true) as HTMLElement;
      clone.setAttribute("data-preview-style", "true");
      doc.head.appendChild(clone);
    });
    setMount(doc.body);
  }
  const previewSection = (SECTION_KEYS as readonly string[]).includes(selected)
    ? selected
    : selected === "vehicle-categories"
      ? "hero"
      : undefined;
  const previewLanding =
    edit && previewSection
      ? {
          ...landing,
          layout: { ...landing.layout, sections: [previewSection] },
        }
      : landing;
  const scale = Math.max(0.15, Math.min(1, available / width));
  return (
    <div className="preview-canvas" ref={holder}>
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
        style={{ width: width * scale, height: height * scale }}
      >
        <iframe
          ref={frame}
          title="Homepage device preview"
          srcDoc={
            '<!DOCTYPE html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"/><title>SpareLab preview</title></head><body></body></html>'
          }
          sandbox="allow-same-origin"
          onLoad={ready}
          style={{
            width,
            height,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        />
        {mount &&
          createPortal(
            <LandingProvider landing={previewLanding}>
              <LandingPage
                edit={edit}
                selected={selected}
                onSelect={onSelect}
                dark={dark}
                design={design}
              />
            </LandingProvider>,
            mount,
          )}
      </div>
    </div>
  );
}
