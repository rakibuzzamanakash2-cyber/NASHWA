"use client";

import { useState } from "react";
import Link from "next/link";
import Lightbox from "@/components/Lightbox";
import { taka } from "@/lib/taka";
import OrderFormCard from "./OrderFormCard";
import type { ChatMessage, OrderFormData } from "./types";
import { PlainPhoto } from "@/components/Photo";
import { useT } from "@/i18n/client";

interface ChatBubbleProps {
  message: ChatMessage;
  asShop: boolean;
  shopName?: string;
}

export default function ChatBubble({ message, asShop, shopName }: ChatBubbleProps) {
  const t = useT();
  const [isPhotoOpen, setIsPhotoOpen] = useState(false);
  const isMine = (message.sender_role === "seller") === asShop;
  const formData = typeof message.form_data === "string" ? JSON.parse(message.form_data) : message.form_data;

  if (message.message_type === "order_form" && formData) {
    return <OrderFormCard messageUid={message.message_uid} shopUid={message.shop_uid} form={formData as OrderFormData} asShop={asShop} shopName={shopName} />;
  }

  if (message.message_type === "image" && message.image_url) {
    return (
      <>
        <button type="button" aria-label={t.chat.viewPhoto} onClick={() => setIsPhotoOpen(true)} className="block overflow-hidden !rounded-2xl border border-line bg-page cursor-zoom-in">
          <PlainPhoto
            src={message.image_url}
            alt=""
            className="block h-52 w-52 object-cover"
            fallback={<span className="flex h-52 w-52 items-center justify-center p-4 text-center text-sm text-muted">{t.chat.photoMissing}</span>}
          />
        </button>
        {isPhotoOpen && <Lightbox src={message.image_url} alt="" onClose={() => setIsPhotoOpen(false)} />}
      </>
    );
  }

  if (message.message_type === "product_ref" && message.product_ref_uid) {
    return (
      <Link href={`/product/${message.product_ref_uid}`} className="card block px-4 py-3 text-sm hover:border-brand">
        <span className="block font-semibold">{formData?.title || t.common.product}</span>
        {formData?.price && <span className="block font-bold">{taka(formData.price)}</span>}
      </Link>
    );
  }

  return (
    <p
      className={`max-w-full px-3.5 py-2 text-sm whitespace-pre-wrap wrap-anywhere ${
        isMine ? "rounded-2xl rounded-br-sm bg-brand text-white" : "rounded-2xl rounded-bl-sm border border-line bg-white"
      }`}
    >
      {message.message_text}
    </p>
  );
}
