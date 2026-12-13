"use client";

import { useState } from "react";
import { liveFrame, liveNarrowFrame } from "../lib/tui-frames";
import { LiveTerminal } from "./LiveTerminal";

const SEATS: Record<string, string> = {
  Mira: "near you, on the right",
  Sam: "near you, on the left",
  Jules: "across the room, ahead",
  Ava: "across the room, behind",
  Ken: "far left",
  Rio: "far right",
};

export function HeroStage() {
  const [who, setWho] = useState<string | null>("Mira");
  const label =
    "The Cliks terminal app in a live room called Friday deep work, with six teammates placed around your desk and the room controls on the right.";

  return (
    <div className="relative">
      <LiveTerminal
        frame={liveFrame}
        cols={98}
        title="cliks join CLIK-7Q2M4X"
        label={label}
        className="hidden sm:block"
        onActive={setWho}
      />
      <LiveTerminal
        frame={liveNarrowFrame}
        cols={60}
        title="cliks join CLIK-7Q2M4X"
        label={label}
        className="sm:hidden"
      />
      <div
        className="float-card -bottom-5 left-4 hidden sm:flex lg:-left-8"
        aria-live="off"
      >
        <span className="min-w-[15rem]">
          {who ? (
            <>
              <span className="font-medium">{who} is typing</span>
              <span className="text-mute"> · {SEATS[who] ?? "in the room"}</span>
            </>
          ) : (
            <span className="text-mute">Room is quiet · 7 here</span>
          )}
        </span>
      </div>
    </div>
  );
}
