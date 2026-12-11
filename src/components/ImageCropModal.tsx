"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import Cropper from "react-easy-crop";
import type { Area } from "react-easy-crop";
import { Redo } from "@mynaui/icons-react";
import Modal from "@/components/Modal";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { useToastStore } from "@/zustand/toastStore";
import { useT } from "@/i18n/client";

interface ImageCropModalProps {
  src: string;
  title: string;
  aspect?: number;
  round?: boolean;
  onCropped: (photo: Blob) => void;
  onClose: () => void;
}

// Draws the turned photo first, then cuts out the chosen part. The crop area
// from the cropper is measured on the turned photo.
async function cropPhoto(src: string, area: Area, rotation: number, aspect: number): Promise<Blob> {
  const image = await createImageBitmap(await (await fetch(src)).blob());
  const angle = (rotation * Math.PI) / 180;
  const boxWidth = Math.abs(Math.cos(angle) * image.width) + Math.abs(Math.sin(angle) * image.height);
  const boxHeight = Math.abs(Math.sin(angle) * image.width) + Math.abs(Math.cos(angle) * image.height);

  const width = aspect >= 1 ? 1200 : Math.round(1200 * aspect);
  const height = Math.round(width / aspect);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't crop photos.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";
  ctx.scale(width / area.width, height / area.height);
  ctx.translate(boxWidth / 2 - area.x, boxHeight / 2 - area.y);
  ctx.rotate(angle);
  ctx.drawImage(image, -image.width / 2, -image.height / 2);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Couldn't crop the photo."))), "image/jpeg", 0.9),
  );
}

export default function ImageCropModal({ src, title, aspect = 1, round = false, onCropped, onClose }: ImageCropModalProps) {
  const addToast = useToastStore((s) => s.addToast);
  const t = useT();
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [area, setArea] = useState<Area | null>(null);
  const [working, setWorking] = useState(false);

  const handleDone = async () => {
    if (!area) return;
    setWorking(true);
    try {
      const photo = await cropPhoto(src, area, rotation, aspect);
      onCropped(photo);
      onClose();
    } catch (err) {
      addToast(err instanceof Error ? t.photos.cropFailed : t.photos.cropFailed, "error");
      setWorking(false);
    }
  };

  // In the page body, so it is never inside another form
  return createPortal(
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnPlain}>{t.common.cancel}</button>
          <button type="button" onClick={handleDone} disabled={working || !area} className={btnPrimary}>{working ? t.photos.cropping : t.photos.use}</button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="relative h-[min(340px,48dvh)] overflow-hidden rounded-lg bg-black">
          <Cropper
            image={src}
            crop={crop}
            zoom={zoom}
            rotation={rotation}
            aspect={aspect}
            cropShape={round ? "round" : "rect"}
            showGrid={!round}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={(_, pixels) => setArea(pixels)}
          />
        </div>
        <div className="flex items-center gap-4">
          <label className="flex flex-1 items-center gap-3 text-sm font-semibold">
            {t.photos.zoom}
            <input type="range" min={1} max={3} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1 accent-brand" />
          </label>
          <button type="button" onClick={() => setRotation((rotation + 90) % 360)} className={btnPlain}>
            <Redo size={17} /> {t.photos.turn}
          </button>
        </div>
      </div>
    </Modal>,
    document.body,
  );
}
