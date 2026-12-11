"use client";

import { Image as ImageIcon } from "@mynaui/icons-react";
import Photo from "@/components/Photo";
import { useT } from "@/i18n/client";

interface ProductPhotoProps {
  src: string | null | undefined;
  alt: string;
  sizes: string;
  iconSize?: number;
  className?: string;
  priority?: boolean;
}

// A product photo that fills its box. If there is no photo, or it can't be
// loaded, a plain picture sign shows instead.
export default function ProductPhoto({ src, alt, sizes, iconSize = 32, className = "object-cover", priority }: ProductPhotoProps) {
  const t = useT();
  return (
    <Photo
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={className}
      fallback={
        <span className="absolute inset-0 flex items-center justify-center text-[#b9b4b0]">
          <ImageIcon size={iconSize} stroke={1.25} aria-label={src ? `${alt}, ${t.photo.notAvailable}` : t.photo.none} />
        </span>
      }
    />
  );
}
