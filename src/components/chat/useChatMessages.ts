"use client";

import { useCallback, useEffect, useState } from "react";
import { uploadImageToCloudinary } from "@/lib/cloudinary-upload";
import { connectSocket } from "@/lib/socket-client";
import type { ChatMessage } from "./types";

interface ChatOptions {
  shopUid: string | null;
  customerUid: string | null;
  asShop: boolean;
}

// Loads one conversation, keeps it live and sends messages.
// Used by the customer chat, the shop dashboard and the small chat window.
export function useChatMessages({ shopUid, customerUid, asShop }: ChatOptions) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!shopUid || !customerUid) return;
    let active = true;
    // Each conversation gets its own component (they are keyed by the
    // conversation), so the messages start empty and loading here.

    // Loading the messages also marks them as read
    const load = async () => {
      try {
        const params = new URLSearchParams({ shopUid, customerUid, isSellerView: String(asShop) });
        const res = await fetch(`/api/chat?${params}`);
        const data = await res.json();
        if (active && res.ok) setMessages(data.messages || []);
      } catch (err) {
        console.error("Couldn't load the chat:", err);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();

    const socket = connectSocket();
    socket.emit("join:chat", { shopId: shopUid, userId: customerUid });

    const onMessage = (message: ChatMessage) => {
      const belongsHere =
        message.shop_uid === shopUid && (message.sender_uid === customerUid || message.receiver_uid === customerUid);
      if (!active || !belongsHere) return;
      // An order form is sent again when its status changes
      setMessages((prev) =>
        prev.some((item) => item.message_uid === message.message_uid)
          ? prev.map((item) => (item.message_uid === message.message_uid ? message : item))
          : [...prev, message],
      );
      if ((message.sender_role === "seller") !== asShop) load();
    };
    // Messages may have arrived while the connection was lost
    socket.on("chat:message", onMessage);
    socket.on("connect", load);

    return () => {
      active = false;
      socket.emit("leave:chat", { shopId: shopUid, userId: customerUid });
      socket.off("chat:message", onMessage);
      socket.off("connect", load);
    };
  }, [shopUid, customerUid, asShop]);

  // Returns an error text when the message could not be sent
  const send = useCallback(
    async (text: string, photo?: File): Promise<string | null> => {
      if (!shopUid || !customerUid) return "Choose a conversation first.";
      try {
        const imageUrl = photo ? await uploadImageToCloudinary(photo, "nashwa_chat") : null;
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
          body: JSON.stringify({
            shopUid,
            receiverUid: asShop ? customerUid : undefined,
            isShopMode: asShop,
            messageType: photo ? "image" : "text",
            messageText: photo ? "Photo" : text,
            imageUrl,
          }),
        });
        const data = await res.json();
        return res.ok && data.success ? null : data.error || "Couldn't send the message.";
      } catch (err) {
        return photo && err instanceof Error ? err.message : "No connection. Your message was not sent.";
      }
    },
    [shopUid, customerUid, asShop],
  );

  return { messages, loading, send };
}
