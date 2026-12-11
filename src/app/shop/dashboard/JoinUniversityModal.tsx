"use client";

import { useState, useEffect, useRef } from "react";
import { useToastStore } from "@/zustand/toastStore";
import { uploadPrivateDocument } from "@/lib/cloudinary-upload";
import Field, { FIELD } from "@/components/Field";
import Modal from "@/components/Modal";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { useRouter } from "next/navigation";

interface University {
  university_uid: string;
  university_name: string;
}

interface JoinUniversityModalProps {
  shopUid: string;
  onClose: () => void;
}

export default function JoinUniversityModal({ shopUid, onClose }: JoinUniversityModalProps) {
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
          addToast("Failed to load universities", "error");
        }
      } catch (err) {
        console.error(err);
        addToast("Error loading universities", "error");
      } finally {
        setLoadingUnis(false);
      }
    };
    fetchUnis();
  }, [addToast]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      if (file.size > 10 * 1024 * 1024) return addToast("Choose a file smaller than 10 MB.", "error");
      setDocumentFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedUni) return addToast("Choose your university.", "error");
    if (!studentId.trim()) return addToast("Enter your student ID number.", "error");
    if (!documentFile) return addToast("Choose a photo or PDF of your student ID.", "error");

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
        addToast("Request sent. An admin will check it.", "success");
        onClose();
        router.refresh();
      } else {
        addToast(data.message || "Failed to submit request.", "error");
      }
    } catch (err) {
      console.error(err);
      addToast((err instanceof Error && err.message) || "Error submitting request. Please try again.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      title="Join a university"
      text="An admin checks your student ID first."
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnPlain}>Cancel</button>
          <button type="submit" form="join-form" disabled={isSubmitting || loadingUnis} className={btnPrimary}>
            {isSubmitting ? "Sending..." : "Send request"}
          </button>
        </>
      }
    >
      <form id="join-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="University">
          <select required disabled={loadingUnis} value={selectedUni} onChange={(e) => setSelectedUni(e.target.value)} className={FIELD}>
            <option value="" disabled>{loadingUnis ? "Loading..." : "Choose your university"}</option>
            {universities.map((uni) => <option key={uni.university_uid} value={uni.university_uid}>{uni.university_name}</option>)}
          </select>
        </Field>
        <Field label="Student ID number">
          <input required value={studentId} onChange={(e) => setStudentId(e.target.value)} className={FIELD} />
        </Field>
        <div className="flex flex-col gap-1 text-sm">
          <span className="font-semibold">Student ID card</span>
          <button type="button" onClick={() => fileInputRef.current?.click()} className={`${btnPlain} w-full !justify-between overflow-hidden`}>
            <span className="truncate">{documentFile ? documentFile.name : "Choose a photo or PDF"}</span>
            <span className="text-brand">Browse</span>
          </button>
          <span className="text-xs text-muted">Only admins can see it. Up to 10 MB.</span>
          <input ref={fileInputRef} type="file" accept="image/*,application/pdf" aria-label="Student ID card" onChange={handleFileChange} className="hidden" />
        </div>
      </form>
    </Modal>
  );
}
