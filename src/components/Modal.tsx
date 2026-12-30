"use client";

import { ReactNode, useEffect, useRef } from "react";

export default function Modal({
  label,
  onClose,
  closeOnBackdrop = false,
  children,
}: {
  label: string;
  onClose: () => void;
  closeOnBackdrop?: boolean;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog || dialog.open) return;

    dialog.showModal();
    // showModal จะโฟกัสปุ่มปิด ถ้ามีช่องที่ควรพิมพ์ก่อนให้ย้ายไปช่องนั้น
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label={label}
      onClose={onClose}
      onClick={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto border border-line bg-surface text-ink backdrop:bg-ink/60"
    >
      <div className="sticky top-0 z-10 flex h-0 justify-end">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="h-12 w-12 bg-surface text-xl text-muted hover:text-ink"
        >
          ✕
        </button>
      </div>
      {children}
    </dialog>
  );
}
