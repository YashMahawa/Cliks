"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Odometer roll for one proof figure. The strip rests on the real figure before
 * and after the roll, so the number is always correct even with no script.
 */
export function CountRoll({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [phase, setPhase] = useState<"rest" | "armed" | "done">("rest");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = el.getBoundingClientRect();
    if (box.top < window.innerHeight) return; // already on screen: leave it be
    setPhase("armed");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          requestAnimationFrame(() => setPhase("done"));
          io.disconnect();
        }
      },
      { threshold: 0.6 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <span ref={ref} aria-label={value} className="inline-flex">
      {value.split("").map((ch, i) => {
        if (!/\d/.test(ch)) {
          return (
            <span key={i} aria-hidden>
              {ch}
            </span>
          );
        }
        const d = Number(ch);
        // Strip: the real digit, then a few digits to roll through, then the real digit.
        const strip = [d, (d + 3) % 10, (d + 6) % 10, (d + 8) % 10, d];
        const at = phase === "armed" ? 0 : phase === "done" ? strip.length - 1 : 0;
        return (
          <span key={i} className="roll" aria-hidden>
            <span
              className="roll-strip"
              style={{
                transform: `translateY(-${at}em)`,
                transitionDelay: `${i * 90}ms`,
                transitionDuration: phase === "done" ? undefined : "0ms",
              }}
            >
              {strip.map((n, j) => (
                <span key={j}>{n}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}
