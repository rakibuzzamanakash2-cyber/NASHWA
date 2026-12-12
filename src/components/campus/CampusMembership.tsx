"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check } from "@mynaui/icons-react";
import Modal from "@/components/Modal";
import Field, { FIELD } from "@/components/Field";
import VerifiedBadge from "./VerifiedBadge";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { uploadPrivateDocument } from "@/lib/cloudinary-upload";
import { useToastStore } from "@/zustand/toastStore";
import { useT } from "@/i18n/client";
import type { Membership } from "@/lib/campusMember";

interface CampusMembershipProps {
  universityUid: string;
  signedIn: boolean;
  /** The campus this person joined, which may be another one */
  membership: Membership | null;
}

const post = async (url: string, body: unknown) => {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || data.message || "");
  return data;
};

// Join / leave a campus, and the student check that gives the verified badge
export default function CampusMembership({ universityUid, signedIn, membership }: CampusMembershipProps) {
  const t = useT();
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const [busy, setBusy] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const isHere = membership?.university_uid === universityUid;

  const run = async (url: string, done: string) => {
    setBusy(true);
    try {
      await post(url, { universityUid });
      addToast(done, "success");
      router.refresh();
    } catch (error) {
      addToast((error instanceof Error && error.message) || t.campus.failed, "error");
    } finally {
      setBusy(false);
    }
  };

  if (!signedIn) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/email" className={btnPrimary}>{t.campus.join}</Link>
        <span className="text-xs text-muted">{t.campus.signInToJoin}</span>
      </div>
    );
  }

  if (!isHere) {
    return (
      <div className="flex flex-col gap-1">
        <button type="button" disabled={busy} onClick={() => run("/api/campus/join", t.campus.joined)} className={`${btnPrimary} w-fit`}>
          {t.campus.join}
        </button>
        {membership && <span className="text-xs text-muted">{t.campus.willLeave(membership.short_name || membership.university_name)}</span>}
      </div>
    );
  }

  const status = membership.verify_status;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-brand/10 px-3 py-2 text-sm font-semibold text-brand">
          <Check size={16} /> {t.campus.member}
        </span>
        {status === "verified" && <VerifiedBadge label={t.campus.verified} />}
        {status === "pending" && <span className="text-xs text-muted">{t.campus.checking}</span>}
        {(status === "none" || status === "rejected") && (
          <button type="button" onClick={() => setVerifying(true)} className={btnPlain}>{t.campus.getVerified}</button>
        )}
        <button type="button" disabled={busy} onClick={() => run("/api/campus/leave", t.campus.left)} className="text-xs text-muted hover:text-brand hover:underline cursor-pointer">
          {t.campus.leave}
        </button>
      </div>
      {status === "rejected" && (
        <p className="text-xs text-red-700">{t.campus.notAccepted}{membership.reject_note ? `: ${membership.reject_note}` : ""}</p>
      )}
      {verifying && <VerifyModal onClose={() => setVerifying(false)} />}
    </div>
  );
}

function VerifyModal({ onClose }: { onClose: () => void }) {
  const t = useT();
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const fileRef = useRef<HTMLInputElement>(null);
  const [studentId, setStudentId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId.trim()) return addToast(t.dash.enterYourStudentId, "error");
    if (!file) return addToast(t.dash.choosePhotoOrPdf, "error");
    setSending(true);
    try {
      const document = await uploadPrivateDocument(file, "sid");
      await post("/api/campus/verify", { studentId: studentId.trim(), document });
      addToast(t.campus.sent, "success");
      onClose();
      router.refresh();
    } catch (error) {
      addToast((error instanceof Error && error.message) || t.campus.failed, "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      title={t.campus.verifyTitle}
      text={t.campus.verifyText}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <button type="button" onClick={onClose} className={btnPlain}>{t.dash.cancel}</button>
          <button type="submit" form="verify-form" disabled={sending} className={btnPrimary}>
            {sending ? t.dash.sending : t.dash.sendRequest}
          </button>
        </>
      }
    >
      <form id="verify-form" onSubmit={submit} className="flex flex-col gap-4">
        <Field label={t.dash.studentIdNumber}>
          <input required maxLength={100} value={studentId} onChange={(e) => setStudentId(e.target.value)} className={FIELD} />
        </Field>
        <div className="flex flex-col gap-1 text-sm">
          <span className="font-semibold">{t.dash.studentIdCard}</span>
          <button type="button" onClick={() => fileRef.current?.click()} className={`${btnPlain} w-full !justify-between overflow-hidden`}>
            <span className="truncate">{file ? file.name : t.dash.choosePhotoOrPdf2}</span>
            <span className="text-brand">{t.dash.browse}</span>
          </button>
          <span className="text-xs text-muted">{t.dash.onlyAdminsCanSee}</span>
          <input
            ref={fileRef}
            type="file"
            accept="image/*,application/pdf"
            aria-label={t.dash.studentIdCard}
            onChange={(e) => {
              const picked = e.target.files?.[0];
              if (!picked) return;
              if (picked.size > 10 * 1024 * 1024) return addToast(t.dash.chooseFileSmallerThan, "error");
              setFile(picked);
            }}
            className="hidden"
          />
        </div>
      </form>
    </Modal>
  );
}
