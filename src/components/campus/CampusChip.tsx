"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin } from "@mynaui/icons-react";
import { useToastStore } from "@/zustand/toastStore";
import Modal from "@/components/Modal";
import InstitutionPicker from "@/components/institutions/InstitutionPicker";
import { useT } from "@/i18n/client";
import type { Institution } from "@/lib/institutionTypes";

interface CampusChipProps {
  campus: { university_uid: string; university_name: string } | null;
}

// "Your campus: UIU · Change", or a prompt to pick one. The home feed and
// the bottom bar start from the picked campus.
export default function CampusChip({ campus }: CampusChipProps) {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const addToast = useToastStore((s) => s.addToast);

  const save = async (universityUid: string | null) => {
    setSaving(true);
    try {
      const res = await fetch("/api/campus", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({ universityUid }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t.campus.saveFailed);
      setOpen(false);
      router.refresh();
    } catch (error) {
      addToast(error instanceof Error ? error.message : t.campus.saveFailed, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="card flex items-center gap-3 px-3.5 py-2.5">
        <MapPin size={20} className="shrink-0 text-brand" />
        <p className="min-w-0 flex-1 text-sm leading-snug">
          {campus ? (
            <>
              <span className="text-muted">{t.campus.yours} </span>
              <span className="font-semibold">{campus.university_name}</span>
            </>
          ) : (
            <span className="text-muted">{t.campus.prompt}</span>
          )}
        </p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`shrink-0 text-sm font-semibold cursor-pointer ${
            campus ? "text-brand hover:underline" : "px-3 py-1.5 rounded-lg bg-brand text-white hover:bg-brand-dark"
          }`}
        >
          {campus ? t.campus.change : t.campus.choose}
        </button>
      </div>

      {open && (
        <Modal title={t.campus.title} text={t.campus.text} onClose={() => setOpen(false)} size="sm">
          <div className="flex flex-col gap-3">
            <InstitutionPicker
              label={t.campus.title}
              value={null}
              onChange={(inst: Institution | null) => inst && !saving && save(inst.university_uid)}
            />
            {campus && (
              <button
                type="button"
                disabled={saving}
                onClick={() => save(null)}
                className="self-start text-sm text-muted hover:text-brand hover:underline cursor-pointer disabled:opacity-50"
              >
                {t.campus.clear}
              </button>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
