"use client";

import { useEffect, useRef } from "react";
import type { Frame } from "../lib/tui-frames";
import { TerminalFrame } from "./TerminalFrame";

/**
 * Wraps a real TUI frame and lights peers the way the CLI does: a burst of
 * typing turns ○ into ◆ for a moment. Static under reduced motion.
 */
export function LiveTerminal({
  frame,
  cols,
  title,
  label,
  className = "",
  solo = false,
  onActive,
}: {
  frame: Frame;
  cols: number;
  title: string;
  label: string;
  className?: string;
  solo?: boolean;
  onActive?: (name: string | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const activeRef = useRef(onActive);
  activeRef.current = onActive;

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const peers = Array.from(root.querySelectorAll<HTMLElement>(".tui-peer"));
    if (!peers.length) return;
    const count = root.querySelector<HTMLElement>("[data-typing-count]");
    const timers: number[] = [];
    let visible = true;

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(root);

    const sync = () => {
      const on = peers.filter((p) => p.hasAttribute("data-on"));
      if (count) count.textContent = String(on.length);
      const near = on.find((p) => p.dataset.peer === "Mira") ?? on[0];
      activeRef.current?.(near?.dataset.peer ?? null);
    };

    const burst = () => {
      if (!visible || document.hidden) return;
      const peer = peers[Math.floor(Math.random() * peers.length)];
      peer.setAttribute("data-on", "");
      sync();
      const hold = 900 + Math.random() * 2200;
      timers.push(
        window.setTimeout(() => {
          peer.removeAttribute("data-on");
          sync();
        }, hold)
      );
    };

    sync();
    const loop = window.setInterval(burst, 950);
    return () => {
      window.clearInterval(loop);
      timers.forEach((t) => window.clearTimeout(t));
      io.disconnect();
    };
  }, []);

  return (
    <div ref={ref} className={`term-window ${solo ? "solo-frame" : ""} ${className}`}>
      <div className="term-bar" aria-hidden>
        <span className="term-dots">
          <i />
          <i />
          <i />
        </span>
        <span className="term-title">{title}</span>
      </div>
      <div className="term-body">
        <TerminalFrame frame={frame} cols={cols} livePeers label={label} />
      </div>
    </div>
  );
}
