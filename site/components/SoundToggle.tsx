"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useAcoustic } from "./AcousticProvider";

/** Master switch for every sound on the page. */
export function SoundToggle() {
  const { soundOn, setSoundOn, setRoomOn } = useAcoustic();
  return (
    <button
      type="button"
      onClick={() => {
        if (soundOn) setRoomOn(false);
        setSoundOn(!soundOn);
      }}
      aria-pressed={soundOn}
      aria-label={soundOn ? "Mute page sounds" : "Turn page sounds on"}
      title={soundOn ? "Sound on" : "Sound off"}
      className="sound-toggle"
    >
      {soundOn ? (
        <Volume2 className="h-[17px] w-[17px]" strokeWidth={1.75} aria-hidden />
      ) : (
        <VolumeX className="h-[17px] w-[17px]" strokeWidth={1.75} aria-hidden />
      )}
      <span className="hidden text-xs lg:inline">{soundOn ? "Sound on" : "Sound off"}</span>
    </button>
  );
}
