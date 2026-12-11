"use client";

import { useRef, useState } from "react";
import { Image as ImageIcon } from "@mynaui/icons-react";
import ImageCropModal from "@/components/ImageCropModal";
import { uploadImageToCloudinary } from "@/lib/cloudinary-upload";
import { useToastStore } from "@/zustand/toastStore";
import { useT } from "@/i18n/client";

interface ImageUploadProps {
  label: string;
  folder: string;
  value: string | null;
  onUploaded: (url: string) => void;
  aspect?: number;
  round?: boolean;
}

// Choose a photo, crop it, and it uploads by itself.
export default function ImageUpload({ label, folder, value, onUploaded, aspect = 1, round = false }: ImageUploadProps) {
  const addToast = useToastStore((s) => s.addToast);
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const choose = (file?: File) => {
    if (inputRef.current) inputRef.current.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return addToast(t.photos.chooseImage, "error");
    const reader = new FileReader();
    reader.onload = () => setCropSrc(reader.result as string);
    reader.readAsDataURL(file);
  };

  const upload = async (photo: Blob) => {
    setUploading(true);
    try {
      onUploaded(await uploadImageToCloudinary(photo, folder));
    } catch (err) {
      addToast(err instanceof Error ? err.message : t.photos.notUploaded, "error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm font-semibold">{label}</span>
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          choose(e.dataTransfer.files[0]);
        }}
        style={{ aspectRatio: aspect }}
        className={`relative flex flex-col items-center justify-center gap-1 overflow-hidden border text-sm font-semibold cursor-pointer disabled:cursor-wait ${round ? "w-28 !rounded-full" : "w-full"} ${
          value ? "border-line" : "border-dashed border-[#a09b97] text-muted hover:border-brand hover:text-brand"
        }`}
      >
        {value ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <span className="absolute bottom-2 rounded-lg bg-white px-3 py-1.5 leading-none text-[#1a1a1a]">{t.photos.changeShort}</span>
          </>
        ) : (
          <>
            <ImageIcon size={24} stroke={1.5} />
            {t.photos.add}
          </>
        )}
        {uploading && (
          <span className="absolute inset-0 flex items-center justify-center bg-white/80 text-[#1a1a1a]" role="status">{t.photos.uploading}</span>
        )}
      </button>
      <input ref={inputRef} type="file" accept="image/*" aria-label={label} className="hidden" onChange={(e) => choose(e.target.files?.[0])} />
      {cropSrc && <ImageCropModal src={cropSrc} aspect={aspect} round={round} title={t.photos.crop} onClose={() => setCropSrc(null)} onCropped={upload} />}
    </div>
  );
}
