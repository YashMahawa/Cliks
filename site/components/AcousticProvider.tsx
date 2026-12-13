"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

/**
 * Web Audio playback of the real Cliks sample pack (a copy of the CLI's).
 *
 * - Your own keys and clicks on the page play a sample, like the CLI does.
 * - "Room sound" plays teammates typing around you: short bursts from seats
 *   that are panned left or right and quieter when farther away.
 * - Audio integrity rule: if the WAVs fail to load, stay silent. Never fall
 *   back to a synthesized oscillator beep.
 */

export type Seat = { name: string; pan: number; gain: number; where: string };

export type ClickEvent =
  | { source: "you"; kind: "keyboard" | "mouse"; key?: string }
  | { source: "peer"; kind: "keyboard" | "mouse"; seat: Seat };

type Listener = (event: ClickEvent) => void;

/** How the room is mixed, mirroring the CLI's Listening settings. */
export type RoomMix = {
  volume: number;
  density: number;
  spatial: boolean;
  keyboard: boolean;
  mouse: boolean;
  ambient: string;
  ambientVolume: number;
};

export const DEFAULT_MIX: RoomMix = {
  volume: 0.7,
  density: 0.8,
  spatial: true,
  keyboard: true,
  mouse: true,
  ambient: "off",
  ambientVolume: 0.5,
};

/** The CLI's quick signal sounds, played from the sender's seat. */
const REACTION_BEATS: Record<string, [number, "keyboard" | "mouse"][]> = {
  wave: [[0, "mouse"], [90, "keyboard"], [180, "mouse"]],
  nice: [[0, "keyboard"], [110, "keyboard"]],
  coffee: [[0, "mouse"], [160, "keyboard"]],
  celebrate: [[0, "keyboard"], [70, "mouse"], [140, "keyboard"], [210, "mouse"]],
  break: [[0, "mouse"], [220, "mouse"]],
};

interface AcousticContextProps {
  triggerSound: () => void;
  triggerMouseSound: () => void;
  playAt: (kind: "keyboard" | "mouse", pan?: number, gain?: number) => void;
  soundOn: boolean;
  setSoundOn: (on: boolean) => void;
  roomOn: boolean;
  setRoomOn: (on: boolean) => void;
  subscribe: (listener: Listener) => () => void;
  mix: RoomMix;
  setMix: (patch: Partial<RoomMix>) => void;
  playSignal: (reaction: string, seat?: Seat) => void;
}

const AcousticContext = createContext<AcousticContextProps | undefined>(undefined);

export function useAcoustic() {
  const context = useContext(AcousticContext);
  if (!context) {
    throw new Error("useAcoustic must be used within an AcousticProvider");
  }
  return context;
}

/** Subscribe to every click the page plays (yours and teammates'). */
export function useClickEvents(listener: Listener) {
  const { subscribe } = useAcoustic();
  const ref = useRef(listener);
  ref.current = listener;
  useEffect(() => subscribe((e) => ref.current(e)), [subscribe]);
}

/** The six teammates in the hero room, with where they sit relative to you. */
export const ROOM_SEATS: Seat[] = [
  { name: "Mira", pan: 0.55, gain: 1, where: "near you, on the right" },
  { name: "Sam", pan: -0.5, gain: 0.95, where: "near you, on the left" },
  { name: "Jules", pan: 0.15, gain: 0.62, where: "across the room" },
  { name: "Ava", pan: -0.2, gain: 0.6, where: "behind you" },
  { name: "Ken", pan: -0.9, gain: 0.45, where: "far left" },
  { name: "Rio", pan: 0.9, gain: 0.45, where: "far right" },
];

const keyboardFiles = [
  "sounds/keyboard/key-01.wav",
  "sounds/keyboard/key-02.wav",
  "sounds/keyboard/key-03.wav",
  "sounds/keyboard/key-04.wav",
  "sounds/keyboard/key-05.wav",
];

const mouseFiles = ["sounds/mouse/mouse-01.wav"];

/** Resolve sample paths against the page, so the site also works from a sub-path. */
function resolveSample(path: string) {
  try {
    return new URL(path, document.baseURI).href;
  } catch {
    return `/${path}`;
  }
}

/** Flash a CSS hook without React re-renders (avoids lag on rapid keystrokes). */
function flashPresence() {
  const root = document.documentElement;
  root.dataset.cliksPulse = "1";
  window.clearTimeout((flashPresence as { t?: number }).t);
  (flashPresence as { t?: number }).t = window.setTimeout(() => {
    delete root.dataset.cliksPulse;
  }, 160);
}

export function AcousticProvider({ children }: { children: React.ReactNode }) {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const keyboardBuffersRef = useRef<AudioBuffer[]>([]);
  const mouseBuffersRef = useRef<AudioBuffer[]>([]);
  const loadingRef = useRef<Promise<void> | null>(null);
  const listenersRef = useRef(new Set<Listener>());
  const [soundOn, setSoundOnState] = useState(true);
  const [roomOn, setRoomOnState] = useState(false);
  const soundOnRef = useRef(true);
  const roomOnRef = useRef(false);
  const [mix, setMixState] = useState<RoomMix>(DEFAULT_MIX);
  const mixRef = useRef<RoomMix>(DEFAULT_MIX);
  const ambientRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    try {
      if (window.localStorage.getItem("cliks-sound") === "off") {
        soundOnRef.current = false;
        setSoundOnState(false);
      }
    } catch {
      // storage can be blocked; the default stays on
    }
  }, []);

  const emit = useCallback((event: ClickEvent) => {
    for (const listener of listenersRef.current) listener(event);
  }, []);

  const subscribe = useCallback((listener: Listener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  /** Create the audio context and load samples; wake it when called from a user gesture. */
  const unlock = useCallback(() => {
    try {
      let ctx = audioCtxRef.current;
      if (!ctx) {
        const AudioContextClass =
          window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioContextClass) return;
        ctx = new AudioContextClass();
        audioCtxRef.current = ctx;
      }
      if (ctx.state === "suspended") void ctx.resume();
      if (!loadingRef.current) {
        const context = ctx;
        const decode = async (path: string) => {
          const response = await fetch(resolveSample(path));
          if (!response.ok) throw new Error("audio fetch failed");
          return context.decodeAudioData(await response.arrayBuffer());
        };
        loadingRef.current = Promise.all([
          Promise.all(keyboardFiles.map(decode)).catch(() => [] as AudioBuffer[]),
          Promise.all(mouseFiles.map(decode)).catch(() => [] as AudioBuffer[]),
        ])
          .then(([keyboard, mouse]) => {
            keyboardBuffersRef.current = keyboard;
            mouseBuffersRef.current = mouse;
          })
          .catch(() => {
            // AUDIO INTEGRITY: fail silently, never fall back to synthesized beeps.
          });
      }
    } catch {
      // AUDIO INTEGRITY: fail silently.
    }
  }, []);

  const playAt = useCallback((kind: "keyboard" | "mouse", pan = 0, gain = 1) => {
    if (!soundOnRef.current) return;
    const ctx = audioCtxRef.current;
    const buffers = kind === "mouse" ? mouseBuffersRef.current : keyboardBuffersRef.current;
    if (!ctx || buffers.length === 0) return;
    if (ctx.state === "suspended") void ctx.resume();

    const now = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = buffers[Math.floor(Math.random() * buffers.length)];
    source.playbackRate.setValueAtTime(0.92 + Math.random() * 0.16, now);

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime((0.85 + Math.random() * 0.3) * 0.6 * gain, now);
    source.connect(gainNode);

    let tail: AudioNode = gainNode;
    if (pan !== 0 && typeof ctx.createStereoPanner === "function") {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
      gainNode.connect(panner);
      tail = panner;
    }
    tail.connect(ctx.destination);
    source.start(now);
  }, []);

  const triggerSound = useCallback(() => {
    playAt("keyboard");
    flashPresence();
  }, [playAt]);

  const triggerMouseSound = useCallback(() => {
    playAt("mouse");
    flashPresence();
  }, [playAt]);

  const setSoundOn = useCallback(
    (on: boolean) => {
      soundOnRef.current = on;
      setSoundOnState(on);
      try {
        window.localStorage.setItem("cliks-sound", on ? "on" : "off");
      } catch {
        // ignore
      }
      if (on) unlock();
    },
    [unlock]
  );

  const setRoomOn = useCallback(
    (on: boolean) => {
      roomOnRef.current = on;
      setRoomOnState(on);
      if (on) {
        unlock();
        if (!soundOnRef.current) {
          soundOnRef.current = true;
          setSoundOnState(true);
          try {
            window.localStorage.setItem("cliks-sound", "on");
          } catch {
            // ignore
          }
        }
      }
    },
    [unlock]
  );

  // Load the samples up front so the first click is not silent.
  useEffect(() => {
    unlock();
    return () => {
      const ctx = audioCtxRef.current;
      audioCtxRef.current = null;
      loadingRef.current = null;
      if (ctx) void ctx.close();
    };
  }, [unlock]);

  // Your own keys and clicks.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.isComposing) return;
      if (e.key === "Shift" || e.key === "Control" || e.key === "Alt" || e.key === "Meta") return;
      unlock();
      triggerSound();
      emit({ source: "you", kind: "keyboard", key: e.key });
    };
    const handlePointerDown = (e: PointerEvent) => {
      unlock();
      if (e.button !== 0 && e.button !== 2) return;
      const target = e.target as HTMLElement | null;
      // Keycaps play a key sound of their own.
      if (target?.closest("[data-keycap]")) return;
      triggerMouseSound();
      emit({ source: "you", kind: "mouse" });
    };
    // Some mobile browsers only allow audio after the touch ends.
    const handleTouchEnd = () => unlock();

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [emit, triggerMouseSound, triggerSound, unlock]);

  // Teammates typing around you, while room sound is on.
  useEffect(() => {
    if (!roomOn) return;
    let cancelled = false;
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => {
      timers.push(window.setTimeout(fn, ms));
    };

    // A teammate's key, mixed the way the CLI's Listening settings say.
    const peerHit = (kind: "keyboard" | "mouse", seat: Seat) => {
      const m = mixRef.current;
      if (kind === "keyboard" ? m.keyboard : m.mouse) {
        playAt(kind, m.spatial ? seat.pan : 0, seat.gain * m.volume * 1.15);
      }
      emit({ source: "peer", kind, seat });
    };

    const burst = () => {
      if (cancelled) return;
      if (!document.hidden) {
        const seat = ROOM_SEATS[Math.floor(Math.random() * ROOM_SEATS.length)];
        const count = 3 + Math.floor(Math.random() * 6);
        let t = 0;
        for (let i = 0; i < count; i++) {
          const kind = Math.random() < 0.08 ? "mouse" : "keyboard";
          later(() => {
            if (!cancelled) peerHit(kind, seat);
          }, t);
          // An unhurried typing pace, like someone thinking as they work.
          t += 120 + Math.random() * 170;
        }
        // Sometimes a second person overlaps, like a real room.
        if (Math.random() < 0.25) {
          const other = ROOM_SEATS[Math.floor(Math.random() * ROOM_SEATS.length)];
          if (other !== seat) {
            let ot = 200 + Math.random() * 400;
            for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) {
              later(() => {
                if (!cancelled) peerHit("keyboard", other);
              }, ot);
              ot += 130 + Math.random() * 150;
            }
          }
        }
        // Density sets how often the room speaks up: quieter rooms leave longer gaps.
        const density = Math.max(0.15, mixRef.current.density);
        later(burst, t + (650 + Math.random() * 2000) / density);
      } else {
        later(burst, 1000);
      }
    };

    later(burst, 250);
    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [roomOn, emit, playAt]);

  const setMix = useCallback((patch: Partial<RoomMix>) => {
    mixRef.current = { ...mixRef.current, ...patch };
    setMixState(mixRef.current);
  }, []);

  const playSignal = useCallback(
    (reaction: string, seat?: Seat) => {
      const beats = REACTION_BEATS[reaction];
      if (!beats) return;
      unlock();
      const m = mixRef.current;
      for (const [delay, kind] of beats) {
        window.setTimeout(
          () => playAt(kind, seat && m.spatial ? seat.pan : 0, (seat ? seat.gain : 0.8) * m.volume * 1.15),
          delay
        );
      }
    },
    [playAt, unlock]
  );

  // The private room tone: a looping track that only plays while the room is on.
  useEffect(() => {
    const mode = mix.ambient;
    const active = roomOn && soundOn && mode !== "off";
    let audio = ambientRef.current;
    if (!active) {
      audio?.pause();
      return;
    }
    const src = resolveSample(`ambient/${mode}.mp3`);
    if (!audio) {
      audio = new Audio();
      audio.loop = true;
      audio.preload = "auto";
      ambientRef.current = audio;
    }
    if (audio.src !== src) audio.src = src;
    audio.volume = Math.min(1, Math.max(0, mix.ambientVolume * mix.volume * 0.55));
    void audio.play().catch(() => {
      // Autoplay can be refused until the next tap; stay quiet.
    });
  }, [mix.ambient, mix.ambientVolume, mix.volume, roomOn, soundOn]);

  useEffect(
    () => () => {
      ambientRef.current?.pause();
      ambientRef.current = null;
    },
    []
  );

  const value = useMemo(
    () => ({
      triggerSound,
      triggerMouseSound,
      playAt,
      soundOn,
      setSoundOn,
      roomOn,
      setRoomOn,
      subscribe,
      mix,
      setMix,
      playSignal,
    }),
    [triggerSound, triggerMouseSound, playAt, soundOn, setSoundOn, roomOn, setRoomOn, subscribe, mix, setMix, playSignal]
  );

  return <AcousticContext.Provider value={value}>{children}</AcousticContext.Provider>;
}
