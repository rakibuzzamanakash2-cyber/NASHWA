"use client";

import { useState } from "react";
import { useT } from "@/i18n/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChatMessages, X } from "@mynaui/icons-react";
import Conversation from "@/components/chat/Conversation";
import { ChatAvatar } from "@/components/chat/ThreadRow";
import { btnPrimary } from "@/lib/buttons";
import { useToastStore } from "@/zustand/toastStore";

interface ContactSellerWidgetProps {
  shopUid: string;
  shopName: string;
  shopOwnerUid: string;
  shopAvatar: string | null;
  currentUser: { uid: string; username: string } | null;
  iconOnly?: boolean;
}

// The "Message" button of a shop. It opens a small chat over the page.
export default function ContactSellerWidget({ shopUid, shopName, shopOwnerUid, shopAvatar, currentUser, iconOnly = false }: ContactSellerWidgetProps) {
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const t = useT();
  const [isOpen, setIsOpen] = useState(false);

  // Owners can't write to their own shop
  if (currentUser?.uid === shopOwnerUid) return null;

  const handleOpen = () => {
    if (!currentUser) {
      addToast(t.contact.signIn, "error");
      router.push("/email");
      return;
    }
    setIsOpen(true);
  };

  return (
    <>
      <button type="button" onClick={handleOpen} aria-label={iconOnly ? t.contact.message : undefined} title={iconOnly ? t.contact.message : undefined} className={iconOnly ? `${btnPrimary} h-9 w-9 !p-0` : btnPrimary}>
        <ChatMessages size={18} />
        {!iconOnly && t.contact.messageShort}
      </button>

      {isOpen && currentUser && (
        <div role="dialog" aria-label={t.contact.chatWith(shopName)} className="animate-in fixed inset-x-0 bottom-0 z-50 flex h-[min(560px,88dvh)] flex-col overflow-hidden rounded-t-3xl border border-line bg-white shadow-2xl sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-96 sm:rounded-3xl">
          <header className="flex items-center gap-3 border-b border-line px-4 py-3">
            <ChatAvatar name={shopName} url={shopAvatar} size="h-10 w-10 text-base" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-bold leading-tight">{shopName}</p>
              <Link href={`/chat?shopId=${encodeURIComponent(shopUid)}`} className="text-sm leading-tight text-brand hover:underline">{t.contact.openFull}</Link>
            </div>
            <button type="button" onClick={() => setIsOpen(false)} aria-label={t.contact.close} className="-mr-2 p-2 cursor-pointer hover:text-brand">
              <X size={22} />
            </button>
          </header>
          <Conversation key={shopUid} shopUid={shopUid} customerUid={currentUser.uid} asShop={false} shopName={shopName} emptyText={t.contact.ask(shopName)} />
        </div>
      )}
    </>
  );
}
