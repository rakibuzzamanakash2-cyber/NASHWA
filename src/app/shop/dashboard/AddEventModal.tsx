"use client";

import { useEffect, useState } from "react";
import Field, { FIELD } from "@/components/Field";
import ImageUpload from "@/components/ImageUpload";
import Modal from "@/components/Modal";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { useToastStore } from "@/zustand/toastStore";

interface AddEventModalProps {
  shopUid: string;
  universityName?: string | null;
  onClose: () => void;
  onCreated: () => void;
}

export default function AddEventModal({ shopUid, universityName, onClose, onCreated }: AddEventModalProps) {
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
      .catch(() => addToast("Couldn't load the universities.", "error"));
  }, [addToast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (new Date(form.endsAt) <= new Date(form.startAt)) return addToast("The event must end after it starts.", "error");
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
      if (!res.ok) return addToast(data.message || "Couldn't add the event.", "error");
      addToast("Event added", "success");
      onCreated();
      onClose();
    } catch {
      addToast("No connection. Try again.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Add an event"
      text="It shows on the home page and on Feasts & events."
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnPlain}>Cancel</button>
          <button type="submit" form="event-form" disabled={saving} className={btnPrimary}>{saving ? "Adding..." : "Add event"}</button>
        </>
      }
    >
      <form id="event-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <ImageUpload label="Cover photo (optional)" folder="nashwa_events" aspect={2.5} value={imageUrl} onUploaded={setImageUrl} />
        <Field label="Event name">
          <input required maxLength={200} value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="Winter pitha feast" className={FIELD} />
        </Field>
        <Field label="University">
          <select required value={form.hostName} onChange={(e) => set({ hostName: e.target.value })} className={FIELD}>
            <option value="" disabled>Choose a university</option>
            {universities.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </Field>
        <Field label="Place">
          <input required maxLength={200} value={form.venue} onChange={(e) => set({ venue: e.target.value })} placeholder="Auditorium lobby, ground floor" className={FIELD} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Starts">
            <input required type="datetime-local" value={form.startAt} onChange={(e) => set({ startAt: e.target.value })} className={FIELD} />
          </Field>
          <Field label="Ends">
            <input required type="datetime-local" min={form.startAt || undefined} value={form.endsAt} onChange={(e) => set({ endsAt: e.target.value })} className={FIELD} />
          </Field>
        </div>
        <Field label="Description">
          <textarea rows={3} value={form.description} onChange={(e) => set({ description: e.target.value })} placeholder="What will people find there?" className={`${FIELD} resize-none`} />
        </Field>
      </form>
    </Modal>
  );
}
