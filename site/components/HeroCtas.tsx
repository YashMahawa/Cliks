"use client";

import { ArrowRight, Volume2 } from "lucide-react";

export function HeroCtas() {
  return (
    <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
      <a href="#room" className="btn-primary h-12 px-6 text-[15px]">
        Create a free room
        <ArrowRight className="btn-arrow h-4 w-4" strokeWidth={1.75} aria-hidden />
      </a>
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event("cliks-start-demo"))}
        className="btn-ghost h-12 px-6 text-[15px]"
      >
        <Volume2 className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden />
        Hear a room
      </button>
    </div>
  );
}
