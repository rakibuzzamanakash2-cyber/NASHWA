"use client";

import { useEffect, useRef } from "react";
import { X } from "@mynaui/icons-react";
import { useT } from "@/i18n/client";

interface ModalProps {
  title: string;
  text?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg";
}

const WIDTH = { sm: "md:max-w-md", md: "md:max-w-lg", lg: "md:max-w-3xl" };

// A window over the page. On phones it opens from the bottom and uses the full width.
export default function Modal({ title, text, onClose, children, footer, size = "md" }: ModalProps) {
  const t = useT();
  const boxRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    boxRef.current?.focus();
    const closeOnEscape = (e: KeyboardEvent) => {
      // Only the window on top closes
      const windows = document.querySelectorAll("[data-modal]");
      if (e.key === "Escape" && windows[windows.length - 1] === boxRef.current) closeRef.current();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      before?.focus?.();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center text-left text-[#1a1a1a] md:items-center md:p-4">
      <div className="absolute inset-0 bg-black/55" onClick={onClose} />
      <div
        ref={boxRef}
        data-modal
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`animate-in relative flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white outline-none md:rounded-3xl ${WIDTH[size]}`}
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-4 py-3.5 md:px-6">
          <div className="min-w-0">
            <h2 className="text-lg font-bold leading-tight">{title}</h2>
            {text && <p className="text-sm text-muted">{text}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label={t.a11y.close} className="-mt-1 -mr-2 p-2 cursor-pointer hover:text-brand">
            <X size={22} />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-5">{children}</div>
        {footer && (
          <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-6">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}
