"use client";

import { useState, useEffect, useRef } from "react";
import { useToastStore } from "@/zustand/toastStore";
import { uploadPrivateDocument } from "@/lib/cloudinary-upload";
import Field, { FIELD } from "@/components/Field";
import Modal from "@/components/Modal";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { useRouter } from "next/navigation";
import { useT } from "@/i18n/client";

interface University {
  university_uid: string;
  university_name: string;
}

interface JoinUniversityModalProps {
  shopUid: string;
  onClose: () => void;
}

export default function JoinUniversityModal({ shopUid, onClose }: JoinUniversityModalProps) {
  const t = useT();
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [universities, setUniversities] = useState<University[]>([]);
  const [loadingUnis, setLoadingUnis] = useState(true);

  const [selectedUni, setSelectedUni] = useState("");
  const [studentId, setStudentId] = useState("");
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchUnis = async () => {
      try {
        const res = await fetch("/api/universities");
        const data = await res.json();
        if (res.ok && data.success) {
          setUniversities(data.universities || []);
        } else {
          addToast(t.dash.failedToLoadUniversities, "error");
        }
      } catch (err) {
        console.error(err);
        addToast(t.dash.errorLoadingUniversities, "error");
      } finally {
        setLoadingUnis(false);
      }
    };
    fetchUnis();
  }, [addToast, t]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      if (file.size > 10 * 1024 * 1024) return addToast(t.dash.chooseFileSmallerThan, "error");
      setDocumentFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedUni) return addToast(t.dash.chooseYourUniversity, "error");
    if (!studentId.trim()) return addToast(t.dash.enterYourStudentId, "error");
    if (!documentFile) return addToast(t.dash.choosePhotoOrPdf, "error");

    setIsSubmitting(true);

    try {
      // 1. Upload to Cloudinary
      const sidDocument = await uploadPrivateDocument(documentFile, "sid");

      // 2. Submit to API
      const res = await fetch("/shop/api/set-shop-university", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          shopUid,
          universityUid: selectedUni,
          studentId: studentId.trim(),
          sidDocument,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        addToast(t.dash.requestSentAdminWill, "success");
        onClose();
        router.refresh();
      } else {
        addToast(data.message || t.dash.failedToSubmitRequest, "error");
      }
    } catch (err) {
      console.error(err);
      addToast((err instanceof Error && err.message) || t.dash.errorSubmittingRequestPlease, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      title={t.dash.joinUniversity}
      text={t.dash.adminChecksYourStudent}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnPlain}>{t.dash.cancel}</button>
          <button type="submit" form="join-form" disabled={isSubmitting || loadingUnis} className={btnPrimary}>
            {isSubmitting ? t.dash.sending : t.dash.sendRequest}
          </button>
        </>
      }
    >
      <form id="join-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label={t.dash.university}>
          <select required disabled={loadingUnis} value={selectedUni} onChange={(e) => setSelectedUni(e.target.value)} className={FIELD}>
            <option value="" disabled>{loadingUnis ? t.dash.loading : t.dash.chooseYourUniversity2}</option>
            {universities.map((uni) => <option key={uni.university_uid} value={uni.university_uid}>{uni.university_name}</option>)}
          </select>
        </Field>
        <Field label={t.dash.studentIdNumber}>
          <input required value={studentId} onChange={(e) => setStudentId(e.target.value)} className={FIELD} />
        </Field>
        <div className="flex flex-col gap-1 text-sm">
          <span className="font-semibold">{t.dash.studentIdCard}</span>
          <button type="button" onClick={() => fileInputRef.current?.click()} className={`${btnPlain} w-full !justify-between overflow-hidden`}>
            <span className="truncate">{documentFile ? documentFile.name : t.dash.choosePhotoOrPdf2}</span>
            <span className="text-brand">{t.dash.browse}</span>
          </button>
          <span className="text-xs text-muted">{t.dash.onlyAdminsCanSee}</span>
          <input ref={fileInputRef} type="file" accept="image/*,application/pdf" aria-label={t.dash.studentIdCard} onChange={handleFileChange} className="hidden" />
        </div>
      </form>
    </Modal>
  );
}
