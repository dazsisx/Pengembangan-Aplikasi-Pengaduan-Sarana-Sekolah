"use client";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

const links = [
  ["beranda", "Beranda"],
  ["cara-kerja", "Cara kerja"],
  ["kategori", "Kategori"],
  ["faq", "FAQ"],
];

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

export function Navigation({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("beranda");
  useEffect(() => {
    const sections = [...links.map(([id]) => id), "unduh"].map(
      (id) => document.getElementById(id)!,
    );
    function update() {
      const current = sections
        .filter(
          (section) =>
            section.getBoundingClientRect().top <= window.innerHeight * 0.28,
        )
        .at(-1);
      setActive(current?.id ?? "beranda");
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  const admin = process.env.NEXT_PUBLIC_ADMIN_URL;
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <div
        className="wrap bar"
        onClick={(e) => {
          if ((e.target as Element).closest("a,.admin")) setOpen(false);
        }}
      >
        {children}
        <nav
          id="menu"
          aria-label="Navigasi utama"
          className={open ? "open" : ""}
        >
          {links.map(([id, label]) => (
            <a
              key={id}
              href={"#" + id}
              aria-current={active === id ? "location" : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
        {admin ? (
          <a className="admin" href={admin}>
            Masuk Admin <ArrowUpRight />
          </a>
        ) : (
          <Popup label="Masuk Admin" admin>
            <p>
              Portal admin belum tersedia. Hubungi pengelola fasilitas sekolah
              atau kampus untuk mendapatkan akses.
            </p>
          </Popup>
        )}
        <button
          className="toggle"
          aria-controls="menu"
          aria-expanded={open}
          aria-label={open ? "Tutup menu" : "Buka menu"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
