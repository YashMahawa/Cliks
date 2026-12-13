"use client";

import { useEffect, useRef, useState } from "react";
import { InteractiveTerminal } from "./InteractiveTerminal";

/**
 * The room screen, working: tilted back like it is lying on a desk, lifting
 * flat as you scroll to it, and ready to use once it is flat.
 */
export function HeroStage() {
  const ref = useRef<HTMLDivElement>(null);
  // One terminal at a time: the full room view on wider screens, the stacked one on phones.
  const [wide, setWide] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // 0 when the stage top sits at the bottom of the screen, 1 when it is a third of the way down.
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.62)));
      el.style.setProperty("--tilt", String(1 - p));
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="stage-persp">
      <div ref={ref} className="stage-tilt">
        <InteractiveTerminal key={wide ? "wide" : "narrow"} variant={wide ? "wide" : "narrow"} />
      </div>
    </div>
  );
}
