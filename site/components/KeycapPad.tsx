"use client";

import { useCallback, useEffect, useRef } from "react";
import { useAcoustic, useClickEvents } from "./AcousticProvider";

const KEYS = ["C", "L", "I", "K", "S"] as const;

const IDLE = "Press any key. Your keyboard is part of the room.";

/**
 * Five keycaps that spell the name. They press when you type, when you tap
 * them, and when a teammate types while room sound is on.
 */
export function KeycapPad() {
  const { playAt, roomOn } = useAcoustic();
  const capRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const captionTimer = useRef<number | null>(null);
  const interacted = useRef(false);

  const say = useCallback((text: string, holdMs = 1800) => {
    const el = captionRef.current;
    if (!el) return;
    el.textContent = text;
    if (captionTimer.current) window.clearTimeout(captionTimer.current);
    captionTimer.current = window.setTimeout(() => {
      if (captionRef.current) captionRef.current.textContent = IDLE;
    }, holdMs);
  }, []);

  const press = useCallback((index: number, peer = false) => {
    const el = capRefs.current[index];
    if (!el) return;
    el.classList.remove("is-down", "is-peer");
    // Restart the press even when the same key repeats quickly.
    void el.offsetWidth;
    el.classList.add("is-down");
    if (peer) el.classList.add("is-peer");
    window.setTimeout(() => el.classList.remove("is-down", "is-peer"), peer ? 140 : 120);
  }, []);

  useClickEvents((event) => {
    if (event.kind !== "keyboard") return;
    if (event.source === "you") {
      interacted.current = true;
      const letter = (event.key ?? "").toUpperCase();
      const exact = KEYS.indexOf(letter as (typeof KEYS)[number]);
      const index = exact >= 0 ? exact : Math.abs(hash(event.key ?? "")) % KEYS.length;
      press(index);
      say("That is you. Your team hears a soft click, never the key.");
    } else {
      press(Math.floor(Math.random() * KEYS.length), true);
      say(`${event.seat.name} is typing · ${event.seat.where}`, 900);
    }
  });

  // On first view, the pad types its own name once.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timers = KEYS.map((_, i) =>
      window.setTimeout(() => {
        if (!interacted.current) press(i);
      }, 700 + i * 150)
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [press]);

  useEffect(() => {
    if (roomOn) say("Room sound is on. Six teammates are working around you.", 2600);
  }, [roomOn, say]);

  return (
    <div className="keypad-wrap">
      <div className="keypad" role="group" aria-label="Cliks keycaps. Tap one to hear a key.">
        {KEYS.map((k, i) => (
          <button
            key={k}
            type="button"
            data-keycap
            ref={(el) => {
              capRefs.current[i] = el;
            }}
            className={`keycap${i === 0 ? " is-accent" : ""}`}
            aria-label={`Key ${k}`}
            onPointerDown={() => {
              interacted.current = true;
              playAt("keyboard");
              press(i);
              say("That is you. Your team hears a soft click, never the key.");
            }}
          >
            <span className="keycap-top">
              <span className="keycap-legend">{k}</span>
            </span>
          </button>
        ))}
      </div>
      <p ref={captionRef} className="keypad-caption" aria-live="off">
        {IDLE}
      </p>
    </div>
  );
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}
