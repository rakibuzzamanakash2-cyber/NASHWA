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
import { useLang, useT } from "@/i18n/client";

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
  const t = useT();
  const lang = useLang();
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
        addToast(data.message || t.admin.somethingWentWrongTry, res.ok ? "success" : "error");
        if (res.ok) {
          setIsRejecting(false);
          router.refresh();
        }
      } catch {
        addToast(t.admin.noConnectionTryAgain, "error");
      }
    });
  };

  return (
    <article className="card overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3.5 md:px-5">
        <div className="min-w-0">
          <h3 className="text-base font-bold leading-tight wrap-break-word">{request.shop_name}</h3>
          <p className="text-xs text-muted">
            {isApproved && request.approved_at ? t.admin.approvedOn(adminDate(request.approved_at, lang)) : t.admin.askedOnDate(adminDate(request.created_at, lang))}
          </p>
        </div>
        {isApproved && <Link href={`/shop/${request.shop_uid}`} target="_blank" className={btnPlain}>{t.admin.seeShop}</Link>}
        {isApproved && <Link href={`/admin/sales/${request.shop_uid}`} className={btnPlain}>{t.adminSales.salesReport}</Link>}
      </header>

      <div className="flex flex-col gap-4 px-4 py-4 text-sm md:px-5">
        <p className="max-w-prose wrap-break-word">{request.shop_description}</p>
        <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          <div>
            <dt className="font-semibold">{t.admin.shop}</dt>
            <dd className="wrap-anywhere">{request.shop_email}<br />{request.shop_phone}<br />{request.shop_location}</dd>
          </div>
          <div>
            <dt className="font-semibold">{t.admin.owner}</dt>
            <dd className="wrap-anywhere">{request.username}<br />{request.user_email}{request.user_phone && <><br />{request.user_phone}</>}</dd>
          </div>
        </dl>
        <DocumentView url={`/admin/api/documents/nid/${request.shop_uid}`} name={t.admin.nationalId} />
      </div>

      {!isApproved && (
        <footer className="flex justify-end gap-2 border-t border-line px-4 py-3 md:px-5">
          <button type="button" disabled={isPending} onClick={() => setIsRejecting(true)} className={btnDanger}>{t.admin.reject}</button>
          <button type="button" disabled={isPending} onClick={() => answer("approve")} className={btnPrimary}>{isPending ? t.admin.saving : t.admin.approveShop}</button>
        </footer>
      )}

      {isRejecting && (
        <Modal
          title={t.admin.rejectX(request.shop_name)}
          size="sm"
          onClose={() => setIsRejecting(false)}
          footer={
            <>
              <button type="button" onClick={() => setIsRejecting(false)} className={btnPlain}>{t.admin.cancel}</button>
              <button type="button" disabled={isPending || !reason.trim()} onClick={() => answer("reject")} className={btnDanger}>{isPending ? t.admin.rejecting : t.admin.rejectShop}</button>
            </>
          }
        >
          <Field label={t.admin.why} hint={t.admin.ownerGetsThisBy}>
            <textarea rows={4} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t.admin.photoOfNationalId} className={`${FIELD} resize-none`} />
          </Field>
        </Modal>
      )}
    </article>
  );
}
