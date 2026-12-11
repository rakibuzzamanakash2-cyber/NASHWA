"use client";

import { useEffect, useState } from "react";
import Field, { FIELD } from "@/components/Field";
import ImageUpload from "@/components/ImageUpload";
import Modal from "@/components/Modal";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { useToastStore } from "@/zustand/toastStore";
import { useT } from "@/i18n/client";

interface AddEventModalProps {
  shopUid: string;
  universityName?: string | null;
  onClose: () => void;
  onCreated: () => void;
}

export default function AddEventModal({ shopUid, universityName, onClose, onCreated }: AddEventModalProps) {
  const t = useT();
  const addToast = useToastStore((s) => s.addToast);
  const [universities, setUniversities] = useState<string[]>(universityName ? [universityName] : []);
  const [form, setForm] = useState({ title: "", hostName: universityName ?? "", venue: "", startAt: "", endsAt: "", description: "" });
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (change: Partial<typeof form>) => setForm((prev) => ({ ...prev, ...change }));

  useEffect(() => {
    fetch("/api/universities")
      .then((res) => res.json())
      .then((data) => setUniversities((data.universities || []).map((item: { university_name: string }) => item.university_name)))
      .catch(() => addToast(t.dash.couldnTLoadUniversities, "error"));
  }, [addToast, t]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (new Date(form.endsAt) <= new Date(form.startAt)) return addToast(t.dash.eventMustEndAfter, "error");
    setSaving(true);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({
          ...form,
          shopUid,
          imageUrl,
          startAt: new Date(form.startAt).toISOString(),
          endsAt: new Date(form.endsAt).toISOString(),
        }),
      });
      const data = await res.json();
      if (!res.ok) return addToast(data.message || t.dash.couldnTAddEvent, "error");
      addToast(t.dash.eventAdded, "success");
      onCreated();
      onClose();
    } catch {
      addToast(t.dash.noConnectionTryAgain, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={t.dash.addEvent2}
      text={t.dash.itShowsOnHome}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnPlain}>{t.dash.cancel}</button>
          <button type="submit" form="event-form" disabled={saving} className={btnPrimary}>{saving ? t.dash.adding : t.dash.addEvent}</button>
        </>
      }
    >
      <form id="event-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <ImageUpload label={t.dash.coverPhotoOptional} folder="nashwa_events" aspect={2.5} value={imageUrl} onUploaded={setImageUrl} />
        <Field label={t.dash.eventName}>
          <input required maxLength={200} value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder={t.dash.winterPithaFeast} className={FIELD} />
        </Field>
        <Field label={t.dash.university}>
          <select required value={form.hostName} onChange={(e) => set({ hostName: e.target.value })} className={FIELD}>
            <option value="" disabled>{t.dash.chooseUniversity}</option>
            {universities.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </Field>
        <Field label={t.dash.place}>
          <input required maxLength={200} value={form.venue} onChange={(e) => set({ venue: e.target.value })} placeholder={t.dash.auditoriumLobbyGroundFloor} className={FIELD} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t.dash.starts}>
            <input required type="datetime-local" value={form.startAt} onChange={(e) => set({ startAt: e.target.value })} className={FIELD} />
          </Field>
          <Field label={t.dash.ends}>
            <input required type="datetime-local" min={form.startAt || undefined} value={form.endsAt} onChange={(e) => set({ endsAt: e.target.value })} className={FIELD} />
          </Field>
        </div>
        <Field label={t.dash.description}>
          <textarea rows={3} value={form.description} onChange={(e) => set({ description: e.target.value })} placeholder={t.dash.whatWillPeopleFind} className={`${FIELD} resize-none`} />
        </Field>
      </form>
    </Modal>
  );
}
