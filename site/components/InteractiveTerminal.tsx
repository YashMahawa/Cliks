"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ROOM_SEATS, useAcoustic, useClickEvents, type RoomMix, type Seat } from "./AcousticProvider";
import { narrowDesk, wideDesk } from "../lib/desk-rows";

/**
 * The Cliks live room screen, rebuilt as a working terminal. Its layout follows
 * sessionModel.View in cli/tui.go cell for cell: every [ button ] can be clicked,
 * and with the terminal focused the app's own shortcuts work. Volume, density,
 * mute, spatial and room tone drive the page's real sound.
 */

type Tone = "accent" | "dim" | "ok" | "warn" | "second" | "third" | "panel" | "onpick" | "select";
type Cell = { t: string; fg?: Tone; bg?: Tone; b?: boolean; act?: string; peer?: string; on?: boolean };
type Line = Cell[];
type Mode = "live" | "help" | "settings" | "control" | "stopped";

const THEMES: Record<string, Record<string, string>> = {
  forest: { accent: "#82d173", panel: "#76a85a", select: "#82d173", onpick: "#10150e", second: "#e8c15a", third: "#63d5ce" },
  ember: { accent: "#f2a65a", panel: "#d97746", select: "#d97746", onpick: "#11100f", second: "#ff7a7a", third: "#ffd166" },
  ocean: { accent: "#33d6e8", panel: "#159bb5", select: "#33d6e8", onpick: "#071013", second: "#66a8ff", third: "#64e6c4" },
  sunset: { accent: "#ff8268", panel: "#f28c52", select: "#f46d8a", onpick: "#160d0e", second: "#f087c2", third: "#ffd166" },
  aurora: { accent: "#52e0c4", panel: "#5eb6c8", select: "#6fa0f5", onpick: "#091016", second: "#c58af0", third: "#f17faa" },
  mono: { accent: "#eeeeee", panel: "#8a8a8a", select: "#eeeeee", onpick: "#111111", second: "#eeeeee", third: "#eeeeee" },
};
const THEME_ORDER = ["ember", "ocean", "forest", "sunset", "aurora", "mono"];

const AMBIENTS = ["off", "still", "lofi", "cloud", "contemplation", "downtempo", "rain", "fire", "cafe"];
const AMBIENT_LABEL: Record<string, string> = {
  off: "off",
  still: "soft focus",
  lofi: "slow flow",
  cloud: "cloud drift",
  contemplation: "contemplation",
  downtempo: "night drive",
  rain: "rain window",
  fire: "fireside",
  cafe: "coffee house",
};

const PRESENCE = ["available", "focus", "break", "dnd"];
const PRESENCE_LABEL: Record<string, string> = {
  available: "available",
  focus: "focus",
  break: "on a break",
  dnd: "do not disturb",
};

const REACTIONS = [
  { key: "wave", glyph: "👋", label: "Wave", phrase: "Hey there!" },
  { key: "nice", glyph: "👍", label: "Nice", phrase: "Nice work!" },
  { key: "coffee", glyph: "☕", label: "Coffee", phrase: "Coffee time?" },
  { key: "celebrate", glyph: "🎉", label: "Celebrate", phrase: "That deserves a celebration!" },
  { key: "break", glyph: "🧘", label: "Break", phrase: "Let’s take a break." },
];

const TEAMS = [
  { name: "Friday deep work", code: "CLIK-7Q2M4X" },
  { name: "Design crit", code: "CLIK-4K8P2D" },
];

const LIVE_SHORTCUTS: [string, string][] = [
  ["1 / 2 / 3 / 4 / 5", "wave, nice, coffee, celebrate, or suggest a break"],
  ["p", "cycle available, focus, break, and do not disturb"],
  ["Up/+, Down/-", "raise or lower volume"],
  ["Right/], Left/[", "raise or lower sound density"],
  ["m / s / f", "toggle mute, spatial audio, or fatigue fade"],
  ["Tab/Shift+S", "open live preferences"],
  ["Esc/q/b", "return to the main control screen"],
  ["x/Ctrl+C", "stop and disconnect this session"],
  ["?", "close this shortcut guide"],
];
const PREF_SHORTCUTS: [string, string][] = [
  ["Up/k, Down/j", "move between preferences"],
  ["Left/h, Right/l", "adjust the selected preference"],
  ["Enter/Space", "toggle the selected preference"],
  ["Tab/Esc/q", "return to the previous screen"],
  ["?", "close this shortcut guide"],
];

const PEER_RE = /([◆○◎]) (Mira|Jules|Ken|Ava|Rio|Sam)/g;
const EMOJI_RE = /\p{Extended_Pictographic}/u;

// ---------- cell helpers ----------

/** Terminal display width: emoji take two cells, variation selectors none. */
function cw(text: string) {
  let n = 0;
  for (const ch of text) {
    if (ch === "️") continue;
    n += EMOJI_RE.test(ch) ? 2 : 1;
  }
  return n;
}
const lw = (line: Line) => line.reduce((n, c) => n + cw(c.t), 0);
const txt = (t: string, fg?: Tone, b?: boolean): Cell => ({ t, fg, b });
const btn = (label: string, act: string): Cell => ({ t: `[ ${label} ]`, fg: "accent", b: true, act });
const sp = (n: number): Cell => ({ t: " ".repeat(Math.max(0, n)) });

function trunc(text: string, width: number) {
  if (cw(text) <= width) return text;
  let out = "";
  for (const ch of text) {
    if (cw(out + ch) > width - 1) break;
    out += ch;
  }
  return out + "…";
}

function fit(line: Line, width: number): Line {
  const w = lw(line);
  if (w <= width) return [...line, sp(width - w)];
  // Trim from the end; only ever plain trailing text overflows here.
  const out: Line = [];
  let used = 0;
  for (const c of line) {
    const cwid = cw(c.t);
    if (used + cwid <= width) {
      out.push(c);
      used += cwid;
    } else {
      out.push({ ...c, t: trunc(c.t, width - used) });
      used = width;
      break;
    }
  }
  return [...out, sp(width - used)];
}

function bar(value: number, cells = 10): Cell[] {
  const v = Math.min(1, Math.max(0, value));
  const filled = Math.round(v * cells);
  return [
    { t: "█".repeat(filled), fg: "accent", b: true },
    { t: "░".repeat(cells - filled), fg: "dim" },
    { t: ` ${Math.round(v * 100)}%` },
  ];
}

/** A rounded lipgloss panel: border, then padding, then content. */
function panel(content: Line[], width: number, height: number, padX = 2, padY = 1): Line[] {
  const inner = width - 2 - padX * 2;
  const rows: Line[] = [];
  const border = (l: string, r: string) => [{ t: l + "─".repeat(width - 2) + r, fg: "panel" as Tone }];
  rows.push(border("╭", "╮"));
  const body: Line[] = [];
  for (let i = 0; i < padY; i++) body.push([]);
  body.push(...content);
  while (body.length < height - 2) body.push([]);
  for (const line of body.slice(0, height - 2)) {
    rows.push([{ t: "│", fg: "panel" }, sp(padX), ...fit(line, inner), sp(padX), { t: "│", fg: "panel" }]);
  }
  rows.push(border("╰", "╯"));
  return rows;
}

function deskLines(rows: string[], lit: Set<string>): Line[] {
  return rows.map((row) => {
    const line: Line = [];
    let last = 0;
    for (const m of row.matchAll(PEER_RE)) {
      const at = m.index ?? 0;
      if (at > last) line.push({ t: row.slice(last, at) });
      line.push({ t: `${m[1]} ${m[2]}`, peer: m[2], on: lit.has(m[2]) });
      last = at + m[0].length;
    }
    if (last < row.length) line.push({ t: row.slice(last) });
    return line;
  });
}

function titleBar(left: string, right: string, width: number): Line {
  const inner = width - 2;
  const rw = cw(right);
  const l = trunc(left, Math.max(8, inner - rw - 2));
  return [{ t: " " + l + " ".repeat(Math.max(2, inner - cw(l) - rw)) + right + " ", fg: "onpick", bg: "select", b: true }];
}

// ---------- the component ----------

type Props = { variant: "wide" | "narrow"; className?: string };

export function InteractiveTerminal({ variant, className = "" }: Props) {
  const { roomOn, setRoomOn, mix, setMix, playSignal, soundOn } = useAcoustic();
  const wide = variant === "wide";
  const W = wide ? 98 : 60;

  const rootRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("live");
  const [message, setMessage] = useState("");
  const [teamIndex, setTeamIndex] = useState(0);
  const [theme, setTheme] = useState("forest");
  const [presence, setPresence] = useState("available");
  const [notifications, setNotifications] = useState(false);
  const [signalSound, setSignalSound] = useState(true);
  const [fatigue, setFatigue] = useState(true);
  const [settingsCursor, setSettingsCursor] = useState(0);
  const [controlCursor, setControlCursor] = useState(0);
  const [now, setNow] = useState(0);
  const [focused, setFocused] = useState(false);
  const [helpFrom, setHelpFrom] = useState<Mode>("live");

  const peerAt = useRef(new Map<string, number>());
  const mine = useRef<number[]>([]);
  const timers = useRef<number[]>([]);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const team = TEAMS[teamIndex];
  const muted = !roomOn;
  const stopped = mode === "stopped";

  // One clock for the typing glow, flow and the health pulse.
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  // With the room on, the peers light up exactly when you hear them.
  useClickEvents((event) => {
    if (event.source === "peer") {
      if (!stopped) peerAt.current.set(event.seat.name, Date.now());
    } else if (event.kind === "keyboard") {
      mine.current.push(Date.now());
      if (mine.current.length > 80) mine.current.splice(0, mine.current.length - 80);
    }
  });

  // With the room off, the desk still shows people working, quietly.
  useEffect(() => {
    if (roomOn || stopped) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = rootRef.current;
    let visible = true;
    const io = root
      ? new IntersectionObserver(([e]) => {
          visible = e.isIntersecting;
        })
      : null;
    if (root && io) io.observe(root);
    const local: number[] = [];
    const loop = window.setInterval(() => {
      if (!visible || document.hidden) return;
      const seat = ROOM_SEATS[Math.floor(Math.random() * ROOM_SEATS.length)];
      const keys = 4 + Math.floor(Math.random() * 6);
      for (let i = 0; i < keys; i++) {
        local.push(window.setTimeout(() => peerAt.current.set(seat.name, Date.now()), i * (150 + Math.random() * 140)));
      }
    }, 1500);
    return () => {
      window.clearInterval(loop);
      local.forEach((t) => window.clearTimeout(t));
      io?.disconnect();
    };
  }, [roomOn, stopped]);

  // ---------- actions ----------

  const say = useCallback((text: string) => setMessage(text), []);

  const sendSignal = useCallback(
    (index: number) => {
      const r = REACTIONS[index];
      if (!r) return;
      say(`Sending to the room  ${r.glyph}`);
      if (!muted) playSignal(r.key);
      later(() => say(`Shared with the room  ${r.glyph}  ${r.phrase}`), 450);
      // Someone in the room answers, from their own seat.
      const seat: Seat = ROOM_SEATS[Math.floor(Math.random() * ROOM_SEATS.length)];
      const answer = REACTIONS[(index + 1 + Math.floor(Math.random() * 2)) % REACTIONS.length];
      later(() => {
        peerAt.current.set(seat.name, Date.now() + 900);
        if (!muted && signalSound) playSignal(answer.key, seat);
        say(`${seat.name} sent ${answer.glyph}  ${answer.phrase}`);
      }, 1700 + Math.random() * 900);
    },
    [later, muted, playSignal, say, signalSound]
  );

  const setMute = useCallback(
    (next: boolean) => {
      setRoomOn(!next);
      say(next ? "Muted. Teammates keep working; you just stop hearing them." : "Listening. Your teammates are around you now.");
    },
    [say, setRoomOn]
  );

  const step = (v: number, d: number, lo = 0, hi = 1) => Math.round(Math.min(hi, Math.max(lo, v + d)) * 100) / 100;

  const changeVolume = useCallback((d: number) => setMix({ volume: step(mix.volume, d) }), [mix.volume, setMix]);
  const changeDensity = useCallback((d: number) => setMix({ density: step(mix.density, d, 0.15) }), [mix.density, setMix]);
  const changeAmbient = useCallback(
    (modeDelta: number, volDelta: number) => {
      const patch: Partial<RoomMix> = {};
      if (modeDelta) {
        const i = AMBIENTS.indexOf(mix.ambient);
        patch.ambient = AMBIENTS[(i + modeDelta + AMBIENTS.length) % AMBIENTS.length];
      }
      if (volDelta) patch.ambientVolume = step(mix.ambientVolume, volDelta);
      setMix(patch);
      const label = AMBIENT_LABEL[patch.ambient ?? mix.ambient];
      if (patch.ambient && patch.ambient !== "off" && muted) say(`Room tone: ${label}. Unmute to hear it.`);
      else if (patch.ambient) say(`Room tone: ${label}`);
    },
    [mix.ambient, mix.ambientVolume, muted, say, setMix]
  );

  // Preference rows, the subset of settingsRows (cli/tui.go) a browser can honour.
  type Row = { label: string; help: string; value: () => Cell[]; apply: (d: number) => void; ranged?: boolean };
  const rows: Row[] = [
    { label: "Volume", help: "overall loudness", value: () => bar(mix.volume, 16), apply: (d) => changeVolume(d * 0.05), ranged: true },
    { label: "Density", help: "hear fewer or more activity sounds", value: () => bar(mix.density, 16), apply: (d) => changeDensity(d * 0.05), ranged: true },
    { label: "Room tone", help: "private soundscape with eight choices", value: () => [txt(AMBIENT_LABEL[mix.ambient])], apply: (d) => changeAmbient(d, 0), ranged: true },
    { label: "Room tone volume", help: "this private layer from 0-100%", value: () => bar(mix.ambientVolume, 16), apply: (d) => changeAmbient(0, d * 0.05), ranged: true },
    { label: "Muted", help: "silence local playback", value: () => [txt(muted ? "on" : "off")], apply: () => setMute(!muted) },
    { label: "Spatial audio", help: "pan teammates around your desk", value: () => [txt(mix.spatial ? "on" : "off")], apply: () => setMix({ spatial: !mix.spatial }) },
    { label: "Fatigue fade", help: "soften long typing bursts", value: () => [txt(fatigue ? "on" : "off")], apply: () => setFatigue((v) => !v) },
    { label: "Hear keyboard", help: "play teammate keyboard events", value: () => [txt(mix.keyboard ? "on" : "off")], apply: () => setMix({ keyboard: !mix.keyboard }) },
    { label: "Hear mouse", help: "play teammate click events", value: () => [txt(mix.mouse ? "on" : "off")], apply: () => setMix({ mouse: !mix.mouse }) },
    { label: "Notifications", help: "native alerts with sender and message", value: () => [txt(notifications ? "on" : "off")], apply: () => setNotifications((v) => !v) },
    { label: "Signal sound", help: "subtle spatial cue from the sender's seat", value: () => [txt(signalSound ? "on" : "off")], apply: () => setSignalSound((v) => !v) },
    {
      label: "Presence",
      help: "available, focus, break, or dnd",
      value: () => [txt(PRESENCE_LABEL[presence])],
      apply: (d) => setPresence((p) => PRESENCE[(PRESENCE.indexOf(p) + d + PRESENCE.length) % PRESENCE.length]),
      ranged: true,
    },
    {
      label: "Theme",
      help: "ember, ocean, forest, sunset, aurora, or mono",
      value: () => [txt(theme)],
      apply: (d) => setTheme((t) => THEME_ORDER[(THEME_ORDER.indexOf(t) + d + THEME_ORDER.length) % THEME_ORDER.length]),
      ranged: true,
    },
  ];

  const controlItems = [
    { key: "resume", label: "Resume Live", help: "return to the same connection; nothing reconnects" },
    { key: "preferences", label: "Preferences", help: "sound, theme, sharing, notifications" },
    ...TEAMS.map((t, i) => ({
      key: `team:${i}`,
      label: `${i === teamIndex ? "● " : ""}${t.name}  ·  ${t.code}`,
      help: i === teamIndex ? "currently connected" : "connect to this saved team",
    })),
    { key: "quit", label: "Quit App", help: "close the app; the room stays as you left it" },
    { key: "stop", label: "Stop", help: "disconnect this device now" },
  ];

  const stopRoom = useCallback(() => {
    setRoomOn(false);
    setMode("stopped");
    setMessage("");
  }, [setRoomOn]);

  const act = useCallback(
    (action: string) => {
      if (action.startsWith("signal:")) return sendSignal(Number(action.slice(7)));
      if (action.startsWith("row:")) {
        const [, i, d] = action.split(":");
        setSettingsCursor(Number(i));
        rows[Number(i)]?.apply(Number(d || 1));
        return;
      }
      if (action.startsWith("ctl:")) {
        const index = Number(action.slice(4));
        setControlCursor(index);
        const item = controlItems[index];
        if (!item) return;
        if (item.key === "resume") {
          setMode("live");
          say("Still connected. No reconnect happened.");
        } else if (item.key === "preferences") {
          setSettingsCursor(0);
          setMode("settings");
        } else if (item.key.startsWith("team:")) {
          const t = Number(item.key.slice(5));
          setMode("live");
          if (t === teamIndex) say(`Already in ${TEAMS[t].name}.`);
          else {
            setTeamIndex(t);
            say(`Joined ${TEAMS[t].name}. The same people, a different room.`);
          }
        } else if (item.key === "quit" || item.key === "stop") stopRoom();
        return;
      }
      switch (action) {
        case "copy-code":
          void navigator.clipboard?.writeText(team.code).catch(() => undefined);
          say(`Copied ${team.code}. Send it to a teammate.`);
          break;
        case "notifications":
          setNotifications((v) => {
            say(`Notifications ${v ? "off" : "on"}`);
            return !v;
          });
          break;
        case "notification-sound":
          setSignalSound((v) => {
            say(`Signal sound ${v ? "off" : "on"}`);
            return !v;
          });
          break;
        case "mute":
          setMute(!muted);
          break;
        case "spatial":
          setMix({ spatial: !mix.spatial });
          say(`Spatial ${mix.spatial ? "off. Everyone sits in the middle." : "on. Teammates sit around you."}`);
          break;
        case "ambient":
          changeAmbient(1, 0);
          break;
        case "ambient-down":
          changeAmbient(0, -0.05);
          break;
        case "ambient-up":
          changeAmbient(0, 0.05);
          break;
        case "prefs":
          setSettingsCursor(0);
          setMode("settings");
          break;
        case "back":
          setControlCursor(0);
          setMode("control");
          say("The live connection stays exactly where it is.");
          break;
        case "stop":
          stopRoom();
          break;
        case "help":
          if (mode === "help") setMode(helpFrom);
          else {
            setHelpFrom(mode === "stopped" ? "live" : mode);
            setMode("help");
          }
          break;
        case "close-help":
          setMode(helpFrom);
          break;
        case "to-live":
          setMode("live");
          break;
        case "rejoin":
          setMode("live");
          say(`Rejoined ${team.name}. Press m or [ Mute on ] to listen.`);
          break;
      }
    },
    [changeAmbient, mix.spatial, muted, say, sendSignal, setMix, setMute, stopRoom, team, teamIndex, rows, controlItems, mode, helpFrom]
  );

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const k = e.key;
    let handled = true;
    if (e.ctrlKey && (k === "c" || k === "C")) {
      if (mode === "stopped") handled = false;
      else stopRoom();
    } else if (e.metaKey || e.altKey || (e.ctrlKey && k !== "c")) {
      handled = false;
    } else if (mode === "help") {
      if (k === "?" || k === "Escape" || k === "q") setMode(helpFrom);
      else handled = false;
    } else if (mode === "stopped") {
      if (k === "Enter" || k === " ") act("rejoin");
      else handled = false;
    } else if (mode === "settings") {
      if (k === "ArrowUp" || k === "k") setSettingsCursor((c) => (c - 1 + rows.length) % rows.length);
      else if (k === "ArrowDown" || k === "j") setSettingsCursor((c) => (c + 1) % rows.length);
      else if (k === "ArrowLeft" || k === "h") rows[settingsCursor].apply(-1);
      else if (k === "ArrowRight" || k === "l" || k === "Enter" || k === " ") rows[settingsCursor].apply(1);
      else if ((k === "Tab" && !e.shiftKey) || k === "Escape" || k === "q") setMode("live");
      else if (k === "?") {
        setHelpFrom("settings");
        setMode("help");
      } else handled = false;
    } else if (mode === "control") {
      if (k === "ArrowUp" || k === "k") setControlCursor((c) => (c - 1 + controlItems.length) % controlItems.length);
      else if (k === "ArrowDown" || k === "j") setControlCursor((c) => (c + 1) % controlItems.length);
      else if (k === "Enter" || k === " ") act(`ctl:${controlCursor}`);
      else if (k === "Escape") say("Esc stays here. Choose Resume Live to go back.");
      else if (k === "?") {
        setHelpFrom("control");
        setMode("help");
      }
      else handled = false;
    } else {
      if (k === "?") {
        setHelpFrom("live");
        setMode("help");
      }
      else if (k >= "1" && k <= "5") sendSignal(Number(k) - 1);
      else if (k === "ArrowUp" || k === "+" || k === "=") changeVolume(0.05);
      else if (k === "ArrowDown" || k === "-") changeVolume(-0.05);
      else if (k === "ArrowRight" || k === "]") changeDensity(0.05);
      else if (k === "ArrowLeft" || k === "[") changeDensity(-0.05);
      else if (k === "m") act("mute");
      else if (k === "s") act("spatial");
      else if (k === "f") {
        setFatigue((v) => {
          say(`Fatigue fade ${v ? "off" : "on"}`);
          return !v;
        });
      } else if (k === "p") {
        const next = PRESENCE[(PRESENCE.indexOf(presence) + 1) % PRESENCE.length];
        setPresence(next);
        say(`Presence: ${PRESENCE_LABEL[next]}`);
      } else if ((k === "Tab" && !e.shiftKey) || k === "S") act("prefs");
      else if (k === "Escape" || k === "q" || k === "b") act("back");
      else if (k === "x") stopRoom();
      else handled = false;
    }
    if (handled) e.preventDefault();
  };

  const onClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>("[data-act]");
    if (target?.dataset.act) act(target.dataset.act);
  };

  // ---------- frame ----------

  const recentPeers = (ms: number) =>
    ROOM_SEATS.map((s) => s.name).filter((n) => now - (peerAt.current.get(n) ?? 0) < ms);

  const lines = useMemo((): Line[] => {
    const lit = new Set(stopped ? [] : recentPeers(650));
    const typing = recentPeers(1800);
    const recentMine = mine.current.filter((t) => now - t < 20000);
    const lastMine = mine.current[mine.current.length - 1] ?? 0;
    const flow: Cell =
      !lastMine || now - lastMine > 8000
        ? txt("idle", "dim")
        : recentMine.length >= 24
          ? txt("deep flow", "ok")
          : recentMine.length >= 5
            ? txt("active", "accent", true)
            : txt("warming", "accent", true);
    const typingText =
      typing.length === 0 ? "quiet" : typing.length === 1 ? `${typing[0]} is typing` : `${typing.length} people typing`;
    const pulse = Math.floor(now / 1000) % 2 === 0 ? "live." : "live ";
    const footerWide: Line = [
      { t: " " },
      { t: "? Help", fg: "dim", act: "help" },
      txt("   1-5 Signals   ↑/↓ Volume   ←/→ Density   ", "dim"),
      { t: "Tab Preferences", fg: "dim", act: "prefs" },
      sp(3),
      { t: "Esc Menu", fg: "dim", act: "back" },
      sp(3),
      { t: "Ctrl+C Stop", fg: "dim", act: "stop" },
    ];
    const footerNarrow: Line = [
      { t: " " },
      { t: "? Help", fg: "dim", act: "help" },
      sp(3),
      { t: "Tab Preferences", fg: "dim", act: "prefs" },
      sp(3),
      { t: "Esc Menu", fg: "dim", act: "back" },
      sp(3),
      { t: "Ctrl+C Stop", fg: "dim", act: "stop" },
    ];
    const footer = wide ? footerWide : footerNarrow;
    const totalRows = wide ? 28 : 49;

    if (mode === "live") {
      const info: Line[] = [
        [txt(team.name.toUpperCase(), "accent", true)],
        [btn(`${team.code}  COPY`, "copy-code")],
        [txt("connected", "ok"), txt(`  ·  7 people here${presence === "available" ? "" : `  ·  you: ${PRESENCE_LABEL[presence]}`}`)],
        [txt(typingText)],
        [txt("Flow: "), flow],
        [txt("Health: "), txt(pulse, "ok"), txt(" | last activity now", "dim")],
        [],
        [txt("LISTENING", "second", true)],
        [txt("Volume  "), ...(muted ? [txt("muted", "warn")] : bar(mix.volume))],
        [txt("Density "), ...bar(mix.density)],
        [btn(`Room tone  ${AMBIENT_LABEL[mix.ambient]}`, "ambient")],
        [btn("Tone −", "ambient-down"), sp(2), ...bar(mix.ambientVolume), sp(2), btn("Tone +", "ambient-up")],
        [btn(`Notifications  ${notifications ? "on" : "off"}`, "notifications")],
        [btn(`Signal sound   ${signalSound ? "on" : "off"}`, "notification-sound")],
        [btn(`Mute ${muted ? "on" : "off"}`, "mute"), sp(3), btn(`Spatial ${mix.spatial ? "on" : "off"}`, "spatial")],
        [],
        [txt("QUICK SIGNALS · ROOM-WIDE", "third", true)],
        [btn("1  👋 Wave", "signal:0"), sp(4), btn("2  👍 Nice", "signal:1")],
        [btn("3  ☕ Coffee", "signal:2"), sp(2), btn("4  🎉 Celebrate", "signal:3")],
        [btn("5  🧘 Break", "signal:4")],
        [txt(trunc(message, wide ? 40 : 54), "dim")],
        [btn("Preferences", "prefs"), sp(3), btn("Back", "back"), sp(3), btn("Stop", "stop")],
      ];
      const header = titleBar(`Cliks  /  ${team.name}  ·  ${team.code}`, "connected  ·  7 here", W);
      if (wide) {
        const desk = panel(deskLines(wideDesk, lit), 50, 23, 0, 0);
        const side = panel(info, 46, 26);
        const body: Line[] = side.map((row, i) => [...(desk[i] ?? [sp(50)]), sp(2), ...row]);
        return [header, ...body, footer];
      }
      const desk = panel(deskLines(narrowDesk, lit), 58, 21, 0, 0).map((r) => [sp(1), ...r, sp(1)]);
      const side = panel(info, 60, 26);
      return [header, ...desk, ...side, footer];
    }

    const screen = (title: string, content: Line[], fullTitle = false): Line[] => {
      const head: Line = fullTitle
        ? titleBar(title, "", W)
        : [{ t: ` ${title} `, fg: "onpick", bg: "select", b: true }];
      const body = panel(content, W, totalRows - 2);
      return [head, ...body, footer];
    };

    if (mode === "help") {
      const list = (helpFrom === "settings" ? PREF_SHORTCUTS : LIVE_SHORTCUTS).map(
        ([keys, desc]): Line => [txt(keys.padEnd(18) + " " + desc)]
      );
      return screen("Cliks Shortcuts", [
        [txt("Keyboard & mouse", "accent", true)],
        [],
        ...list,
        [],
        [txt("Press ? or Esc to return.  ", "dim"), btn("Close", "close-help")],
      ]);
    }

    if (mode === "settings") {
      const content: Line[] = [[txt("Live Settings", "accent", true)], []];
      rows.forEach((row, i) => {
        const value = row.value();
        const valueWidth = value.reduce((n, c) => n + cw(c.t), 0);
        const selected = i === settingsCursor;
        const cells: Line = [
          { t: row.label.padEnd(18) + " ", act: `row:${i}:1` },
          ...value.map((c) => ({ ...c, act: `row:${i}:1` })),
          sp(Math.max(1, 25 - valueWidth)),
        ];
        if (selected && row.ranged) cells.push(btn("−", `row:${i}:-1`), sp(1), btn("+", `row:${i}:1`), sp(2));
        cells.push(txt(row.help, "dim"));
        content.push(selected ? [{ t: "> ", fg: "accent", b: true }, ...cells.map((c) => (c.fg ? c : { ...c, fg: "accent" as Tone, b: true }))] : cells);
      });
      content.push([]);
      content.push([txt(wide ? "Left/right adjusts. Enter toggles. Tab/Esc/q returns to the live room." : "Tap a row to change it.", "dim")]);
      content.push([btn("Back to the room", "to-live")]);
      return screen("Cliks Preferences", content);
    }

    if (mode === "control") {
      const content: Line[] = [
        [txt("Cliks is still connected", "accent", true)],
        [txt("Moving around this screen never restarts the room.")],
        [],
      ];
      controlItems.forEach((item, i) => {
        const selected = i === controlCursor;
        content.push([
          { t: selected ? "> " : "", fg: "accent", b: true },
          { t: `[ ${item.label} ]`, fg: selected ? "accent" : undefined, b: selected, act: `ctl:${i}` },
          sp(2),
          txt(item.help, "dim"),
        ]);
      });
      content.push([]);
      content.push([txt("Esc stays here  ·  Enter chooses  ·  Stop is the only immediate disconnect", "dim")]);
      if (message) content.push([txt(message, "dim")]);
      return screen("Cliks  /  Control", content, true);
    }

    // stopped
    return screen(
      "Cliks  /  Stopped",
      [
        [txt(`Disconnected from ${team.name}`, "accent", true)],
        [txt("Nothing is sent and nothing plays. The room carries on without you.")],
        [],
        [btn("Rejoin the room", "rejoin")],
        [],
        [txt(`In the app: cliks join ${team.code}`, "dim")],
      ],
      true
    );
  }, [now, mode, helpFrom, message, team, presence, mix, muted, notifications, signalSound, fatigue, theme, settingsCursor, controlCursor, wide, W, stopped, teamIndex]);

  const palette = THEMES[theme] ?? THEMES.forest;
  const style = {
    ["--cols" as string]: W,
    ["--t-accent" as string]: palette.accent,
    ["--t-panel" as string]: palette.panel,
    ["--t-select" as string]: palette.select,
    ["--t-onpick" as string]: palette.onpick,
    ["--t-second" as string]: palette.second,
    ["--t-third" as string]: palette.third,
  } as React.CSSProperties;

  return (
    <div className={`term-window term-live ${focused ? "is-focused" : ""} ${className}`}>
      <div className="term-bar" aria-hidden>
        <span className="term-dots">
          <i />
          <i />
          <i />
        </span>
        <span className="term-title">cliks join {team.code}</span>
      </div>
      <div
        ref={rootRef}
        className="term-body term-interactive"
        tabIndex={0}
        role="application"
        aria-roledescription="Cliks terminal"
        aria-label={`Cliks live room, ${team.name}. ${muted ? "Muted." : "Listening."} Volume ${Math.round(mix.volume * 100)} percent. Use the arrow keys, 1 to 5 for signals, Tab for preferences, Escape for the menu.`}
        onKeyDown={onKeyDown}
        onClick={onClick}
        onMouseDown={() => rootRef.current?.focus({ preventScroll: true })}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        <div className="tui-box" style={style}>
          <pre className="tui">
            {lines.map((line, y) => (
              <span key={y} className="tui-line">
                {line.map((c, i) => renderCell(c, `${y}-${i}`))}
                {"\n"}
              </span>
            ))}
          </pre>
        </div>
      </div>
      <p className="term-hint" aria-hidden>
        {focused
          ? soundOn && !muted
            ? "You are in. Try ↑ ↓ ← → for the mix, 1-5 for signals, Tab for preferences, Esc for the menu."
            : "You are in. Press m or click [ Mute on ] to hear the room, then try the arrows, 1-5, Tab and Esc."
          : "Click the terminal and use it like the app. Every [ button ] works."}
      </p>
    </div>
  );
}

const TONE_VAR: Record<Tone, string> = {
  accent: "var(--t-accent)",
  panel: "var(--t-panel)",
  select: "var(--t-select)",
  onpick: "var(--t-onpick)",
  second: "var(--t-second)",
  third: "var(--t-third)",
  dim: "#a9a39a",
  ok: "#55d98b",
  warn: "#ffb454",
};

function renderText(text: string, key: string) {
  const parts = text.split(/(\p{Extended_Pictographic}️?)/u);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <span key={`${key}-e${i}`} className="tui-wide" aria-hidden>
        {part}
      </span>
    ) : (
      part
    )
  );
}

function renderCell(c: Cell, key: string) {
  if (c.peer) {
    return (
      <span key={key} className="tui-peer" data-peer={c.peer} data-on={c.on ? "" : undefined}>
        <span className="tui-glyph" aria-hidden />
        {` ${c.peer}`}
      </span>
    );
  }
  const style: React.CSSProperties = {};
  if (c.fg) style.color = TONE_VAR[c.fg];
  if (c.bg) style.background = TONE_VAR[c.bg];
  if (c.b) style.fontWeight = 700;
  if (c.act) {
    return (
      <span key={key} className="tui-act" data-act={c.act} style={style}>
        {renderText(c.t, key)}
      </span>
    );
  }
  return (
    <span key={key} style={style}>
      {renderText(c.t, key)}
    </span>
  );
}
