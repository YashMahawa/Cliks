"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Ev = { kind: "keyboard" | "mouse"; offsetMs: number };

const GHOST = 'git commit -m "fix the login race"';
const WINDOW_MS = 500;
const SAMPLE: Ev[] = [
  { kind: "keyboard", offsetMs: 0 },
  { kind: "keyboard", offsetMs: 100 },
  { kind: "keyboard", offsetMs: 150 },
  { kind: "keyboard", offsetMs: 250 },
  { kind: "mouse", offsetMs: 300 },
  { kind: "keyboard", offsetMs: 400 },
  { kind: "keyboard", offsetMs: 450 },
];
const MAX_SHOWN = 6;

const round50 = (ms: number) => Math.min(WINDOW_MS, Math.round(ms / 50) * 50);

/**
 * Type into the left box and watch the right box build the exact message a
 * teammate receives: event kinds and 50 ms rounded offsets, sent every 500 ms.
 */
export function PrivacyLab() {
  const [text, setText] = useState(GHOST);
  const [events, setEvents] = useState<Ev[]>(SAMPLE);
  const [batchAt, setBatchAt] = useState(1780000000000);
  const [batches, setBatches] = useState(0);
  const openStart = useRef<number | null>(null);
  const openEvents = useRef<Ev[]>([]);
  const closeTimer = useRef<number | null>(null);
  const userActive = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const record = useCallback((kind: Ev["kind"]) => {
    const now = Date.now();
    if (openStart.current === null) {
      openStart.current = now;
      openEvents.current = [];
      setBatchAt(now);
      closeTimer.current = window.setTimeout(() => {
        setEvents([...openEvents.current]);
        setBatches((n) => n + 1);
        openStart.current = null;
      }, WINDOW_MS);
    }
    openEvents.current.push({ kind, offsetMs: round50(now - openStart.current) });
    setEvents([...openEvents.current]);
  }, []);

  // A ghost types the sample command while you are not typing.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = false;
    let cancelled = false;
    let timer: number | null = null;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(root);

    const run = (i: number) => {
      if (cancelled) return;
      if (userActive.current) return;
      if (!visible) {
        timer = window.setTimeout(() => run(i), 400);
        return;
      }
      if (i === 0) setText("");
      if (i < GHOST.length) {
        setText(GHOST.slice(0, i + 1));
        record("keyboard");
        const ch = GHOST[i];
        const pause = ch === " " ? 140 + Math.random() * 120 : 55 + Math.random() * 110;
        timer = window.setTimeout(() => run(i + 1), pause);
      } else {
        timer = window.setTimeout(() => run(0), 2600);
      }
    };
    timer = window.setTimeout(() => run(0), 600);
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
      io.disconnect();
    };
  }, [record]);

  useEffect(
    () => () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    },
    []
  );

  const shown = events.slice(0, MAX_SHOWN);
  const more = events.length - shown.length;

  return (
    <div ref={rootRef} className="lab">
      <div className="lab-side">
        <div className="lab-label">
          <span>On your machine</span>
          <span>stays here</span>
        </div>
        <label className="sr-only" htmlFor="privacy-try">
          Type anything to see what Cliks would send
        </label>
        <div className="lab-input-row">
          <span className="lab-prompt" aria-hidden>
            $
          </span>
          <input
            id="privacy-try"
            className="lab-input"
            value={text}
            spellCheck={false}
            autoComplete="off"
            placeholder="Type anything here"
            onFocus={() => {
              if (!userActive.current) {
                userActive.current = true;
                setText("");
              }
            }}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Shift" || e.key === "Control" || e.key === "Alt" || e.key === "Meta") return;
              record("keyboard");
            }}
          />
        </div>
        <p className="lab-note">Tap the line and type. Nothing you write here leaves this box.</p>

        <div className="lab-track" aria-hidden>
          <span className="lab-track-label">What leaves, per 500 ms</span>
          <div className="lab-track-bar">
            {events.map((ev, i) => (
              <i
                key={`${batches}-${i}-${ev.offsetMs}`}
                className={ev.kind === "mouse" ? "is-mouse" : ""}
                style={{ left: `${(ev.offsetMs / WINDOW_MS) * 100}%` }}
              />
            ))}
          </div>
          <div className="lab-track-scale">
            <span>0</span>
            <span>250</span>
            <span>500 ms</span>
          </div>
        </div>
      </div>

      <div className="lab-side is-dark">
        <div className="lab-label">
          <span>What a teammate receives</span>
          <span>activity_batch</span>
        </div>
        <pre className="lab-json" aria-live="off">
          {"{\n  "}
          <span className="tok-k">&quot;type&quot;</span>
          {": "}
          <span className="tok-s">&quot;activity_batch&quot;</span>
          {",\n  "}
          <span className="tok-k">&quot;batchStartedAt&quot;</span>
          {`: ${batchAt},\n  `}
          <span className="tok-k">&quot;events&quot;</span>
          {": ["}
          {shown.map((ev, i) => (
            <span key={i}>
              {"\n    { "}
              <span className="tok-k">&quot;kind&quot;</span>
              {": "}
              <span className="tok-s">&quot;{ev.kind}&quot;</span>
              {", "}
              <span className="tok-k">&quot;offsetMs&quot;</span>
              {`: ${ev.offsetMs} }`}
              {i < shown.length - 1 || more > 0 ? "," : ""}
            </span>
          ))}
          {more > 0 ? <span className="lab-more">{`\n    … ${more} more like these`}</span> : null}
          {"\n  ]\n}"}
        </pre>
      </div>
    </div>
  );
}
