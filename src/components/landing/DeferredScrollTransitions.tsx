"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const ScrollTransitions = dynamic(() => import("./ScrollTransitions"), {
  ssr: false,
});

export default function DeferredScrollTransitions() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cancelLoad: (() => void) | undefined;

    function load() {
      motion.removeEventListener("change", scheduleLoad);
      setReady(true);
    }

    function scheduleLoad() {
      cancelLoad?.();
      cancelLoad = undefined;
      if (motion.matches) return;

      if (typeof window.requestIdleCallback === "function") {
        const idle = window.requestIdleCallback(load, { timeout: 2000 });
        cancelLoad = () => window.cancelIdleCallback(idle);
      } else {
        const timeout = window.setTimeout(load, 800);
        cancelLoad = () => window.clearTimeout(timeout);
      }
    }

    motion.addEventListener("change", scheduleLoad);
    scheduleLoad();
    return () => {
      cancelLoad?.();
      motion.removeEventListener("change", scheduleLoad);
    };
  }, []);

  return ready ? <ScrollTransitions /> : null;
}
