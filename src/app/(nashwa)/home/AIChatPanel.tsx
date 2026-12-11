"use client";

import { ChevronsRight, DazeGhost } from "@mynaui/icons-react";
import { useState, useRef } from "react";
import { useT } from "@/i18n/client";

interface Message {
  role: "user" | "assistant";
  content: string;
}

// ready: false when the AI key isn't set, so the panel says it's offline
export default function AIChatPanel({ ready = true }: { ready?: boolean }) {
  const t = useT();
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: ready ? t.ai.hello : t.ai.offHello },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const send = async () => {
    const text = input.trim();
    if (!text || loading || !ready) return;
    const next: Message[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const d = await res.json();
      setMessages([
        ...next,
        {
          role: "assistant",
          content: d.reply || t.ai.sorry,
        },
      ]);
    } catch {
      setMessages([
        ...next,
        { role: "assistant", content: t.ai.connection },
      ]);
    } finally {
      setLoading(false);
      setTimeout(
        () => bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
        80,
      );
    }
  };

  return (
    <div className="card flex flex-col overflow-hidden h-72 lg:h-auto lg:flex-1 lg:min-h-55 lg:max-h-96">
      {/* Header */}
      <div className="p-3 bg-white flex justify-between items-center border-b border-line">
        <div className="flex justify-center items-center gap-2">
          {" "}
          <div className="w-6 h-6 border-2 border-[#787878] rounded-lg flex items-center justify-center">
            <DazeGhost size={18} className="mb-px"/>
          </div>
          <h2 className="text-sm font-semibold">{t.ai.name}</h2>
        </div>
        {ready ? (
          <div className="text-2xs text-green-500 bg-emerald-50 px-2 py-0.5 rounded-full border border-green-300 shrink-0">
            <p>{t.ai.online}</p>
          </div>
        ) : (
          <div className="text-2xs text-muted bg-gray-50 px-2 py-0.5 rounded-full border border-line shrink-0">
            <p>{t.ai.offline}</p>
          </div>
        )}
      </div>

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-3 flex flex-col gap-2 min-h-0">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] px-3 py-2 text-xs border ${
                m.role === "user"
                  ? "bg-brand border-brand text-white rounded-[12px_12px_3px_12px]"
                  : "bg-gray-50 border-line text-[#1a1a1a] rounded-[12px_12px_12px_3px]"
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="px-3 py-2 bg-gray-50 border border-line rounded-[12px_12px_12px_3px] flex gap-1 items-center">
              {[0, 150, 300].map((d) => (
                <span
                  key={d}
                  style={{ animationDelay: `${d}ms` }}
                  className="w-1.5 h-1.5 bg-gray-400 rounded-full inline-block animate-bounce"
                />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Form */}
      <div className="p-2 border-t border-line bg-white flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && send()}
          placeholder={t.ai.placeholder}
          aria-label={t.ai.placeholder}
          disabled={!ready}
          className="flex-1 px-3 py-1.5 text-xs border border-line outline-none bg-white focus:bg-white focus:border-brand transition-all text-[#1a1a1a] rounded-lg"
        />
        <button
          onClick={send}
          disabled={!ready || !input.trim() || loading}
          className="px-3.5 bg-brand text-white border border-brand rounded-lg cursor-pointer flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:bg-brand-dark hover:border-brand-dark"
        >
          <ChevronsRight size={16} aria-label={t.common.send} />
        </button>
      </div>
    </div>
  );
}
