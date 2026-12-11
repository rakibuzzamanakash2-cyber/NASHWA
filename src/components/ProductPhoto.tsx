"use client";

import { useState } from "react";
import Image from "next/image";
import { Image as ImageIcon } from "@mynaui/icons-react";

interface ProductPhotoProps {
  src: string | null;
  alt: string;
  sizes: string;
}

// A product photo that fills its box. If there is no photo, or it can't be
// loaded (for example it was deleted), a plain picture sign shows instead.
export default function ProductPhoto({ src, alt, sizes }: ProductPhotoProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span className="absolute inset-0 flex items-center justify-center text-[#b9b4b0]">
        <ImageIcon size={32} stroke={1.25} aria-label={src ? `${alt}, photo not available` : "No photo"} />
      </span>
    );
  }

  return <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" onError={() => setFailed(true)} />;
}
