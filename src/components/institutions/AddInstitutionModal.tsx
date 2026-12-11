"use client";

import { useState } from "react";
import Link from "next/link";
import Field, { FIELD } from "@/components/Field";
import Modal from "@/components/Modal";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { INSTITUTION_TYPES } from "@/lib/institutionTypes";
import { useT } from "@/i18n/client";
import { useToastStore } from "@/zustand/toastStore";

// Asks to add a missing university, college, school or institute. It shows
// once an admin approves it, and the person who asked is told.
export default function AddInstitutionModal({
  loggedIn,
  initialName = "",
  onClose,
}: {
  loggedIn: boolean;
  initialName?: string;
  onClose: () => void;
}) {
  const t = useT();
  const addToast = useToastStore((s) => s.addToast);
  const [form, setForm] = useState({ name: initialName, type: "", city: "", shortName: "" });
  const [sending, setSending] = useState(false);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/universities", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      addToast(res.ok ? data.message : data.error || t.admin.somethingWentWrongTry, res.ok ? "success" : "error");
      if (res.ok) onClose();
    } catch {
      addToast(t.admin.noConnectionTryAgain, "error");
    } finally {
      setSending(false);
    }
  };

  if (!loggedIn) {
    return (
      <Modal title={t.inst.addTitle} text={t.inst.addText} onClose={onClose} size="sm">
        <Link href="/email" className={`${btnPrimary} w-full`}>{t.inst.logInToAdd}</Link>
      </Modal>
    );
  }

  return (
    <Modal
      title={t.inst.addTitle}
      text={t.inst.addText}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <button type="button" onClick={onClose} className={btnPlain}>{t.common.cancel}</button>
          <button type="submit" form="add-institution" disabled={sending} className={btnPrimary}>
            {sending ? t.inst.sending : t.inst.send}
          </button>
        </>
      }
    >
      <form id="add-institution" onSubmit={submit} className="flex flex-col gap-4">
        <Field label={t.inst.name}>
          <input required minLength={3} maxLength={150} value={form.name} onChange={set("name")} placeholder={t.inst.namePlaceholder} className={FIELD} />
        </Field>
        <Field label={t.inst.kind}>
          <select required value={form.type} onChange={set("type")} className={FIELD}>
            <option value="" disabled>{t.inst.chooseKind}</option>
            {INSTITUTION_TYPES.map((type) => <option key={type} value={type}>{t.inst[type]}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.inst.city}>
            <input required minLength={2} maxLength={60} value={form.city} onChange={set("city")} className={FIELD} />
          </Field>
          <Field label={t.inst.shortName}>
            <input maxLength={20} value={form.shortName} onChange={set("shortName")} className={FIELD} />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
