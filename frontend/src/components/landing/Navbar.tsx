"use client";
import { useState, useRef } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Brand } from "../ui/Brand";
export function Header() {
  const [open, set] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const login = useRef<HTMLDialogElement>(null);
  return (
    <header
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          set(false);
          menu.current?.focus();
        }
      }}
    >
      <div className="wrap bar">
        <Brand />
        <button
          className="menu"
          ref={menu}
          aria-label="Menu"
          aria-controls="main-menu"
          aria-expanded={open}
          onClick={() => set(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav
          id="main-menu"
          className={open ? "open" : ""}
          onClick={() => set(false)}
        >
          <a href="#cara">Cara lapor</a>

          <a href="#pantau">Pantau</a>

          {process.env.NEXT_PUBLIC_ADMIN_URL ? (
            <a className="btn" href={process.env.NEXT_PUBLIC_ADMIN_URL}>
              Masuk <ArrowUpRight />
            </a>
          ) : (
            <button
              className="btn"
              onClick={() => {
                set(false);
                login.current?.showModal();
              }}
            >
              Masuk <ArrowUpRight />
            </button>
          )}
        </nav>
        <dialog
          onClose={() => menu.current?.focus()}
          ref={login}
          aria-label="Masuk"
        >
          <button
            className="close"
            aria-label="Tutup"
            onClick={() => login.current?.close()}
          >
            <X />
          </button>
          <h3>Masuk</h3>Portal sekolah belum tersedia.
        </dialog>
      </div>
    </header>
  );
}
