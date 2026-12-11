"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { Image as ImageIcon, Send } from "@mynaui/icons-react";
import { useToastStore } from "@/zustand/toastStore";
import ChatBubble from "./ChatBubble";
import { dayLabel, timeLabel } from "./types";
import { useChatMessages } from "./useChatMessages";
import { useLang, useT } from "@/i18n/client";

interface ConversationProps {
  shopUid: string;
  customerUid: string;
  asShop: boolean;
  emptyText: string;
  // Shown on the order window, such as "Order from Test Craft Shop"
  shopName?: string;
  // Extra button beside the message box, such as "Order form"
  action?: React.ReactNode;
  onSent?: () => void;
}

// The messages of one chat and the box to write in
export default function Conversation({ shopUid, customerUid, asShop, emptyText, shopName, action, onSent }: ConversationProps) {
  const addToast = useToastStore((s) => s.addToast);
  const t = useT();
  const lang = useLang();
  const { messages, loading, send } = useChatMessages({ shopUid, customerUid, asShop });
  const [text, setText] = useState("");
  const [sending, setSending] = useState<"text" | "photo" | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const count = messages.length;

  // Show the newest message
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [count]);

  // The box grows with the text, up to about five lines
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${Math.min(box.scrollHeight + 2, 132)}px`;
  }, [text]);

  const sendText = async () => {
    const message = text.trim();
    if (!message || sending) return;
    setSending("text");
    setText("");
    const error = await send(message);
    if (error) {
      addToast(error, "error");
      setText((typed) => typed || message);
    } else {
      onSent?.();
    }
    setSending(null);
    boxRef.current?.focus();
  };

  const sendPhoto = async (file?: File) => {
    if (photoRef.current) photoRef.current.value = "";
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return addToast(t.chat.photoTooBig, "error");
    setSending("photo");
    const error = await send("", file);
    if (error) addToast(error, "error");
    else onSent?.();
    setSending(null);
  };

  return (
    <>
      <div ref={listRef} className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto bg-page px-3 py-4 md:px-5" aria-live="polite">
        {loading && count === 0 ? (
          <>
            <div className="skeleton h-10 w-48" />
            <div className="skeleton h-10 w-56 self-end" />
            <div className="skeleton h-10 w-40" />
          </>
        ) : count === 0 ? (
          <p className="m-auto max-w-xs text-center text-sm text-muted">{emptyText}</p>
        ) : (
          messages.map((message, index) => {
            const isMine = (message.sender_role === "seller") === asShop;
            const before = messages[index - 1];
            const after = messages[index + 1];
            const isNewDay = !before || dayLabel(before.created_at, lang) !== dayLabel(message.created_at, lang);
            // One time under messages the same person sent in the same minute
            const endsGroup = !after || after.sender_role !== message.sender_role || timeLabel(after.created_at, lang) !== timeLabel(message.created_at, lang);
            return (
              <Fragment key={message.message_uid}>
                {isNewDay && <p className="my-2 self-center text-xs font-semibold text-muted">{dayLabel(message.created_at, lang)}</p>}
                <div className={`flex max-w-[88%] flex-col md:max-w-[70%] ${isMine ? "items-end self-end" : "items-start self-start"}`}>
                  <ChatBubble message={message} asShop={asShop} shopName={shopName} />
                  {endsGroup && <time className="mt-0.5 mb-2 px-1 text-xs text-muted">{timeLabel(message.created_at, lang)}</time>}
                </div>
              </Fragment>
            );
          })
        )}
        {sending === "photo" && <div className="skeleton h-40 w-40 shrink-0 self-end" role="status" aria-label={t.chat.sendingPhoto} />}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendText();
        }}
        className="flex shrink-0 items-end gap-1.5 border-t border-line bg-white px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:px-3"
      >
        {action}
        <input ref={photoRef} type="file" accept="image/*" className="hidden" onChange={(e) => sendPhoto(e.target.files?.[0])} />
        <button type="button" aria-label={t.chat.sendPhoto} title={t.chat.sendPhoto} disabled={sending !== null} onClick={() => photoRef.current?.click()} className="flex h-11 w-11 shrink-0 items-center justify-center text-muted cursor-pointer hover:bg-page hover:text-brand disabled:opacity-40">
          <ImageIcon size={22} stroke={1.5} />
        </button>
        <textarea
          ref={boxRef}
          rows={1}
          maxLength={2000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              sendText();
            }
          }}
          placeholder={t.chat.write}
          aria-label={t.chat.write}
          className="min-h-11 min-w-0 flex-1 resize-none border border-line bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand"
        />
        <button type="submit" aria-label={t.common.send} disabled={!text.trim() || sending !== null} className="flex h-11 w-11 shrink-0 items-center justify-center bg-brand text-white cursor-pointer hover:bg-brand-dark disabled:opacity-40">
          <Send size={20} />
        </button>
      </form>
    </>
  );
}
