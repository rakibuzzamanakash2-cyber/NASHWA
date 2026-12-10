"use client";

import { useState } from "react";
import { DazeGhost, X } from "@mynaui/icons-react";
import AIChatPanel from "./AIChatPanel";

// On wide screens Nashwa AI is in the right column. Smaller screens have no
// room for it, so it opens from a round button instead.
export default function MobileAIChat() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="lg:hidden fixed right-3 bottom-20 z-20 flex flex-col items-end gap-2">
      {/* Hidden, not removed, so the conversation is kept when it is closed */}
      <div className={`${isOpen ? "block" : "hidden"} w-[min(22rem,calc(100vw-1.5rem))] border border-[#e2e2e2] shadow-xl rounded-xl overflow-hidden`}>
        <AIChatPanel />
      </div>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? "Close Nashwa AI" : "Open Nashwa AI"}
        className="w-12 h-12 rounded-full bg-[#BA5B55] text-white shadow-lg flex items-center justify-center cursor-pointer"
      >
        {isOpen ? <X size={22} /> : <DazeGhost size={24} />}
      </button>
    </div>
  );
}
