"use client";

import { useState } from "react";
import { btnPlain } from "@/lib/buttons";
import { useT } from "@/i18n/client";

interface DocumentViewProps {
  // Opens through a short-lived link that only admins can get
  url: string;
  name: string;
}

export default function DocumentView({ url, name }: DocumentViewProps) {
  const t = useT();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className={btnPlain}>
          {isOpen ? t.admin.hideX(name) : t.admin.showX(name)}
        </button>
        <a href={url} target="_blank" rel="noopener noreferrer" className={btnPlain}>{t.admin.openInNewTab}</a>
      </div>
      {isOpen && <iframe src={url} title={name} className="h-[70dvh] w-full rounded-lg border border-line bg-page" />}
    </div>
  );
}
