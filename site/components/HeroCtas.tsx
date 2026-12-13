"use client";

import { ArrowRight, Volume2, VolumeX } from "lucide-react";
import { useAcoustic } from "./AcousticProvider";

export function HeroCtas() {
  const { roomOn, setRoomOn } = useAcoustic();
  return (
    <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-center">
      <button
        type="button"
        onClick={() => setRoomOn(!roomOn)}
        aria-pressed={roomOn}
        className={`btn-primary h-12 px-6 text-[15px] ${roomOn ? "is-live" : ""}`}
      >
        {roomOn ? (
          <VolumeX className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        ) : (
          <Volume2 className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        )}
        {roomOn ? "Turn the room off" : "Turn on the room"}
      </button>
      <a href="#room" className="btn-ghost h-12 px-6 text-[15px]">
        Create a free room
        <ArrowRight className="btn-arrow h-4 w-4" strokeWidth={1.75} aria-hidden />
      </a>
    </div>
  );
}
