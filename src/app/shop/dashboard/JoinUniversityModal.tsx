"use client";

import { useState, useRef } from "react";
import { useToastStore } from "@/zustand/toastStore";
import { uploadPrivateDocument } from "@/lib/cloudinary-upload";
import Field, { FIELD } from "@/components/Field";
import Modal from "@/components/Modal";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { useRouter } from "next/navigation";
import { useT } from "@/i18n/client";
import InstitutionPicker from "@/components/institutions/InstitutionPicker";
import AddInstitutionModal from "@/components/institutions/AddInstitutionModal";
import type { Institution } from "@/lib/institutionTypes";

interface JoinUniversityModalProps {
  shopUid: string;
  onClose: () => void;
}

export default function JoinUniversityModal({ shopUid, onClose }: JoinUniversityModalProps) {
  const t = useT();
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedUni, setSelectedUni] = useState<Institution | null>(null);
  const [addingInstitution, setAddingInstitution] = useState(false);
  const [studentId, setStudentId] = useState("");
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
          universityUid: selectedUni.university_uid,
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

  // A seller whose institution is missing asks for it, then comes back here
  if (addingInstitution) {
    return <AddInstitutionModal loggedIn onClose={() => setAddingInstitution(false)} />;
  }

  return (
    <Modal
      title={t.dash.joinUniversity}
      text={t.dash.adminChecksYourStudent}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnPlain}>{t.dash.cancel}</button>
          <button type="submit" form="join-form" disabled={isSubmitting} className={btnPrimary}>
            {isSubmitting ? t.dash.sending : t.dash.sendRequest}
          </button>
        </>
      }
    >
      <form id="join-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1 text-sm">
          <span className="font-semibold">{t.dash.university}</span>
          <InstitutionPicker
            label={t.dash.university}
            value={selectedUni}
            onChange={setSelectedUni}
            onAddMissing={() => setAddingInstitution(true)}
          />
        </div>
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
