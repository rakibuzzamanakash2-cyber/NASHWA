"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Field, { FIELD } from "@/components/Field";
import Modal from "@/components/Modal";
import { btnDanger, btnPlain, btnPrimary } from "@/lib/buttons";
import { useToastStore } from "@/zustand/toastStore";
import { adminDate } from "./AdminTabs";
import DocumentView from "./DocumentView";

export interface ShopRequest {
  shop_uid: string;
  shop_name: string;
  shop_email: string;
  shop_phone: string;
  shop_location: string;
  shop_description: string;
  created_at: string;
  approved_at?: string | null;
  username: string;
  user_email: string;
  user_phone: string | null;
}

export default function ShopRequestCard({ request, isApproved }: { request: ShopRequest; isApproved: boolean }) {
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const [isPending, startTransition] = useTransition();
  const [isRejecting, setIsRejecting] = useState(false);
  const [reason, setReason] = useState("");

  const answer = (action: "approve" | "reject") => {
    startTransition(async () => {
      try {
        const res = await fetch("/admin/api/shop-request", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
          body: JSON.stringify({ shop_uid: request.shop_uid, action, reason: reason.trim() }),
        });
        const data = await res.json();
        addToast(data.message || "Something went wrong. Try again.", res.ok ? "success" : "error");
        if (res.ok) {
          setIsRejecting(false);
          router.refresh();
        }
      } catch {
        addToast("No connection. Try again.", "error");
      }
    });
  };

  return (
    <article className="card overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3.5 md:px-5">
        <div className="min-w-0">
          <h3 className="text-base font-bold leading-tight wrap-break-word">{request.shop_name}</h3>
          <p className="text-xs text-muted">
            {isApproved && request.approved_at ? `Approved ${adminDate(request.approved_at)}` : `Asked ${adminDate(request.created_at)}`}
          </p>
        </div>
        {isApproved && <Link href={`/shop/${request.shop_uid}`} target="_blank" className={btnPlain}>See shop</Link>}
      </header>

      <div className="flex flex-col gap-4 px-4 py-4 text-sm md:px-5">
        <p className="max-w-prose wrap-break-word">{request.shop_description}</p>
        <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          <div>
            <dt className="font-semibold">Shop</dt>
            <dd className="wrap-anywhere">{request.shop_email}<br />{request.shop_phone}<br />{request.shop_location}</dd>
          </div>
          <div>
            <dt className="font-semibold">Owner</dt>
            <dd className="wrap-anywhere">{request.username}<br />{request.user_email}{request.user_phone && <><br />{request.user_phone}</>}</dd>
          </div>
        </dl>
        <DocumentView url={`/admin/api/documents/nid/${request.shop_uid}`} name="National ID" />
      </div>

      {!isApproved && (
        <footer className="flex justify-end gap-2 border-t border-line px-4 py-3 md:px-5">
          <button type="button" disabled={isPending} onClick={() => setIsRejecting(true)} className={btnDanger}>Reject</button>
          <button type="button" disabled={isPending} onClick={() => answer("approve")} className={btnPrimary}>{isPending ? "Saving..." : "Approve shop"}</button>
        </footer>
      )}

      {isRejecting && (
        <Modal
          title={`Reject ${request.shop_name}?`}
          size="sm"
          onClose={() => setIsRejecting(false)}
          footer={
            <>
              <button type="button" onClick={() => setIsRejecting(false)} className={btnPlain}>Cancel</button>
              <button type="button" disabled={isPending || !reason.trim()} onClick={() => answer("reject")} className={btnDanger}>{isPending ? "Rejecting..." : "Reject shop"}</button>
            </>
          }
        >
          <Field label="Why?" hint="The owner gets this by email.">
            <textarea rows={4} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="The photo of the National ID is not clear" className={`${FIELD} resize-none`} />
          </Field>
        </Modal>
      )}
    </article>
  );
}
