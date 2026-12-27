"use client";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Brand } from "@/components/ui/Brand";
import { Popup } from "@/components/ui/Popup";
const links = [
  ["beranda", "Beranda"],
  ["cara-kerja", "Cara kerja"],
  ["kategori", "Kategori"],
  ["faq", "FAQ"],
];

export function Navbar() {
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
        <a href="#beranda" aria-label="Facilink, beranda">
          <Brand />
        </a>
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
