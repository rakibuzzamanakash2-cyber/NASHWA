"use client";

import { useState, type ReactNode } from "react";
import Image, { type ImageProps } from "next/image";

type PhotoProps = Omit<ImageProps, "src" | "onError"> & {
  src: string | null | undefined;
  // What shows when there is no photo, or it can't be loaded
  fallback?: ReactNode;
};

// A photo that never shows as a broken image. If the link is empty or the
// photo can't be loaded (for example it was deleted), the fallback shows.
export default function Photo({ src, fallback = null, alt, ...rest }: PhotoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) return <>{fallback}</>;

  return <Image src={src} alt={alt} {...rest} onError={() => setFailedSrc(src)} />;
}

interface PlainPhotoProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallback?: ReactNode;
}

// The same, for a plain <img> that keeps its own size
export function PlainPhoto({ src, alt, className, fallback = null }: PlainPhotoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) return <>{fallback}</>;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={className}
      // A photo can fail before the page is ready, so check it when it's added too
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) setFailedSrc(src);
      }}
      onError={() => setFailedSrc(src)}
    />
  );
}
