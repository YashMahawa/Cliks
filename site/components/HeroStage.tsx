"use client";

import { useEffect, useRef } from "react";
import { liveFrame, liveNarrowFrame } from "../lib/tui-frames";
import { LiveTerminal } from "./LiveTerminal";

const label =
  "The Cliks terminal app in a live room called Friday deep work, with six teammates placed around your desk and the room controls on the right.";

/**
 * The real room screen, tilted back like it is lying on a desk, and lifting
 * flat as you scroll to it.
 */
export function HeroStage() {
  const ref = useRef<HTMLDivElement>(null);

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
        <LiveTerminal frame={liveFrame} cols={98} title="cliks join CLIK-7Q2M4X" label={label} className="hidden sm:block" />
        <LiveTerminal frame={liveNarrowFrame} cols={60} title="cliks join CLIK-7Q2M4X" label={label} className="sm:hidden" />
      </div>
    </div>
  );
}
