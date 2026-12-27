"use client";
import { ArrowUpRight, X } from "lucide-react";
import { useRef, type ReactNode } from "react";
export function Popup({
  label,
  children,
  admin = false,
}: {
  label: string;
  children: ReactNode;
  admin?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className={admin ? "admin" : ""}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        {label}
        {admin && <ArrowUpRight />}
      </button>
      <dialog
        ref={dialog}
        aria-label={label}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        <div className="popup">
          <button
            className="close"
            aria-label="Tutup"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
          <h2>{label}</h2>
          {children}
        </div>
      </dialog>
    </>
  );
}
