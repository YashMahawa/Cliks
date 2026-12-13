"use client";

import { useEffect, useRef } from "react";

/**
 * A 1px line climbs from the foot of the panel to its top as you scroll.
 * Each block fades in whole once the line has passed it.
 * Static on phones and under reduced motion.
 */
export function CarryPanel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const blocks = Array.from(root.querySelectorAll<HTMLElement>(".carry-block"));
    const showAll = () => {
      root.style.setProperty("--carry", "1");
      blocks.forEach((b) => b.setAttribute("data-shown", ""));
    };
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      window.matchMedia("(max-width: 767px)").matches
    ) {
      showAll();
      return;
    }

    let raf = 0;
    const update = () => {
      raf = 0;
      const r = root.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 while the panel's top sits at the foot of the screen, 1 once it reaches 30% from the top.
      const carry = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.7)));
      root.style.setProperty("--carry", carry.toFixed(4));
      const lineTop = r.bottom - carry * r.height;
      blocks.forEach((b) => {
        const br = b.getBoundingClientRect();
        if (lineTop <= br.top + br.height * 0.6) b.setAttribute("data-shown", "");
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className={`carry ${className}`}>
      <span className="carry-line" aria-hidden />
      {children}
    </div>
  );
}
