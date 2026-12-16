"use client";

import { useEffect, useRef, type ReactNode } from "react";

const animationDuration = 1600;
const visibleThreshold = 0.25;
const numberFormat = new Intl.NumberFormat("en-US");

export default function StatCounters({ children }: { children: ReactNode }) {
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = gridRef.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!grid || reducedMotion.matches || !("IntersectionObserver" in window)) {
      return;
    }

    const counters = Array.from(
      grid.querySelectorAll<HTMLElement>("[data-counter]"),
      (element) => ({
        element,
        target: Number(element.dataset.counter),
        finalText: element.textContent,
        lastValue: undefined as number | undefined,
      }),
    ).filter(({ target }) => Number.isFinite(target));
    if (counters.length === 0) return;

    let frame: number | undefined;
    let startedAt: number | undefined;

    function tick(now: number) {
      startedAt ??= now;
      const progress = Math.min((now - startedAt) / animationDuration, 1);
      const eased = 1 - (1 - progress) ** 3;

      for (const counter of counters) {
        const value = Math.round(counter.target * eased);
        if (value !== counter.lastValue) {
          counter.element.textContent = numberFormat.format(value);
          counter.lastValue = value;
        }
      }

      frame = progress < 1 ? requestAnimationFrame(tick) : undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (
          frame !== undefined ||
          startedAt !== undefined ||
          reducedMotion.matches ||
          !entry ||
          entry.intersectionRatio < visibleThreshold
        ) {
          return;
        }
        observer.disconnect();
        frame = requestAnimationFrame(tick);
      },
      { threshold: visibleThreshold },
    );

    function stop() {
      observer.disconnect();
      if (frame === undefined) return;

      cancelAnimationFrame(frame);
      frame = undefined;
      for (const { element, finalText } of counters) {
        element.textContent = finalText;
      }
    }

    function handleMotionChange(event: MediaQueryListEvent) {
      if (event.matches) stop();
    }

    observer.observe(grid);
    reducedMotion.addEventListener("change", handleMotionChange);
    return () => {
      stop();
      reducedMotion.removeEventListener("change", handleMotionChange);
    };
  }, []);

  return <div className="stats-grid" ref={gridRef}>{children}</div>;
}
