"use client";

import { useState } from "react";
import { DazeGhost, X } from "@mynaui/icons-react";
import AIChatPanel from "./AIChatPanel";
import { useT } from "@/i18n/client";

// On wide screens Nashwa AI is in the right column. Smaller screens have no
// room for it, so it opens from a round button instead.
export default function MobileAIChat({ ready = true }: { ready?: boolean }) {
  const t = useT();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="lg:hidden fixed right-3 bottom-20 z-20 flex flex-col items-end gap-2">
      {/* Hidden, not removed, so the conversation is kept when it is closed */}
      <div className={`${isOpen ? "block" : "hidden"} w-[min(22rem,calc(100vw-1.5rem))] shadow-xl rounded-2xl`}>
        <AIChatPanel ready={ready} />
      </div>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? t.ai.close : t.ai.open}
        className="w-12 h-12 rounded-full bg-brand text-white shadow-lg flex items-center justify-center cursor-pointer"
      >
        {isOpen ? <X size={22} /> : <DazeGhost size={24} />}
      </button>
    </div>
  );
}
