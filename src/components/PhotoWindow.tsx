"use client";

import Modal from "@/components/Modal";
import { btnDanger, btnPrimary } from "@/lib/buttons";
import { useT } from "@/i18n/client";

interface PhotoWindowProps {
  title: string;
  src: string;
  onChange: () => void;
  onRemove: () => void;
  onClose: () => void;
}

// Your own photo in full size, with buttons to change or remove it
export default function PhotoWindow({ title, src, onChange, onRemove, onClose }: PhotoWindowProps) {
  const t = useT();
  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onRemove} className={btnDanger}>{t.photos.remove}</button>
          <button type="button" onClick={onChange} className={btnPrimary}>{t.photos.change}</button>
        </>
      }
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="mx-auto max-h-[60dvh] rounded-lg object-contain" />
    </Modal>
  );
}
