"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TabHeader } from "@/app/shop/dashboard/DashboardMenu";
import { EmptyState } from "@/components/PageShell";
import { FIELD } from "@/components/Field";
import { btnDanger, btnPlain, btnPrimary } from "@/lib/buttons";
import { useToastStore } from "@/zustand/toastStore";
import AdminTabs, { adminDate } from "../../component/AdminTabs";
import { useLang, useT } from "@/i18n/client";

export interface StudentRequest {
  user_uid: string;
  username: string;
  email: string;
  university_name: string;
  student_id: string | null;
  verify_status: string;
  reject_note: string | null;
  role: string;
  has_card: boolean;
  sent_at: string;
}

export default function AdminStudentsClient({ requests }: { requests: StudentRequest[] }) {
  const t = useT();
  const [tab, setTab] = useState<"waiting" | "answered">("waiting");
  const waiting = requests.filter((r) => r.verify_status === "pending");
  const answered = requests.filter((r) => r.verify_status !== "pending");
  const shown = tab === "waiting" ? waiting : answered;

  return (
    <>
      <TabHeader title={t.students.title} text={t.students.intro} />
      <AdminTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "waiting", label: t.admin.waiting, count: waiting.length },
          { id: "answered", label: t.admin.answered, count: answered.length },
        ]}
      />
      {shown.length === 0 ? (
        <EmptyState title={tab === "waiting" ? t.students.noneWaiting : t.students.noneAnswered} />
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((request) => <StudentCard key={request.user_uid} request={request} />)}
        </ul>
      )}
    </>
  );
}

function StudentCard({ request }: { request: StudentRequest }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const answer = async (action: "approve" | "reject" | "make_moderator" | "remove_moderator") => {
    setBusy(true);
    try {
      const res = await fetch("/admin/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({ userUid: request.user_uid, action, note }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || t.students.failed);
      addToast(action === "approve" ? t.students.approved : action === "reject" ? t.students.rejected : t.students.saved, "success");
      router.refresh();
    } catch (error) {
      addToast(error instanceof Error ? error.message : t.students.failed, "error");
    } finally {
      setBusy(false);
    }
  };

  const status =
    request.verify_status === "verified" ? t.students.statusVerified
    : request.verify_status === "rejected" ? t.students.statusRejected
    : t.students.statusWaiting;

  return (
    <li className="card flex flex-col gap-3 p-4 text-sm md:px-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-base font-bold leading-tight">{request.username}</p>
          <p className="text-xs text-muted break-all">{request.email}</p>
          <p className="mt-1.5">{request.university_name}</p>
          <p className="text-xs text-muted">
            {t.students.idNumber}: <span className="font-semibold text-[#1a1a1a]">{request.student_id ?? "—"}</span>
            {", "}{adminDate(request.sent_at, lang)}
          </p>
          {request.verify_status !== "pending" && (
            <p className={`mt-1 text-xs font-semibold ${request.verify_status === "rejected" ? "text-red-700" : "text-green-700"}`}>
              {status}{request.reject_note ? `: ${request.reject_note}` : ""}
              {request.role === "moderator" && <span className="ml-2 rounded bg-green-50 px-1.5 py-0.5 text-green-800">{t.students.moderatorBadge}</span>}
            </p>
          )}
        </div>
        {request.has_card && (
          <a
            href={`/admin/api/documents/member/${encodeURIComponent(request.user_uid)}`}
            target="_blank"
            rel="noreferrer"
            className={btnPlain}
          >
            {t.students.viewCard}
          </a>
        )}
      </div>

      {request.verify_status === "verified" && (
        <div className="flex flex-wrap gap-2 border-t border-line pt-3">
          {request.role === "moderator" ? (
            <button type="button" disabled={busy} onClick={() => answer("remove_moderator")} className={btnPlain}>{t.students.removeModerator}</button>
          ) : (
            <button type="button" disabled={busy} onClick={() => answer("make_moderator")} className={btnPlain}>{t.students.makeModerator}</button>
          )}
        </div>
      )}

      {request.verify_status === "pending" && (
        rejecting ? (
          <div className="flex flex-col gap-2 border-t border-line pt-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold">{t.students.noteLabel}</span>
              <input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder={t.students.notePlaceholder} className={FIELD} />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={() => answer("reject")} className={btnDanger}>{t.students.reject}</button>
              <button type="button" disabled={busy} onClick={() => setRejecting(false)} className={btnPlain}>{t.dash.cancel}</button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2 border-t border-line pt-3">
            <button type="button" disabled={busy} onClick={() => answer("approve")} className={btnPrimary}>{t.students.approve}</button>
            <button type="button" disabled={busy} onClick={() => setRejecting(true)} className={btnDanger}>{t.students.reject}</button>
          </div>
        )
      )}
    </li>
  );
}
