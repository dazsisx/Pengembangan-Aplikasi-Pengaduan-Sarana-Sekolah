"use client";

import { useEffect, useRef, useState } from "react";
import { Fan, Check } from "lucide-react";

const steps = [
  {
    title: "Laporan dikirim",
    status: "Menunggu",
    copy: "Pilih ruang kelas dan kategori Elektronik. Jelaskan kerusakannya, lalu kirim laporan dari HP.",
    note: "Kipas di dekat papan tulis tidak berputar saat dinyalakan.",
  },
  {
    title: "Diverifikasi admin",
    status: "Diverifikasi",
    copy: "Admin sekolah memeriksa lokasi dan keterangan yang kamu kirim.",
    note: "Kerusakan kipas sudah dikonfirmasi. Laporan diteruskan ke petugas.",
  },
  {
    title: "Perbaikan dimulai",
    status: "Diproses",
    copy: "Saat petugas memperbaiki kipas, kamu bisa mengikuti kabarnya lewat tanggapan admin.",
    note: "Petugas sedang mengganti sakelar kipas di kelas.",
  },
  {
    title: "Perbaikan selesai",
    status: "Selesai",
    copy: "Cek hasilnya di kelas. Beri ulasan atau minta pemeriksaan ulang jika kipas masih bermasalah.",
    note: "Sakelar sudah diganti. Kipas kembali berputar.",
  },
];

export function HowItWorks() {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  const selectedAt = useRef<number | null>(null);
  useEffect(() => {
    const rows = Array.from(list.current!.children);
    function update() {
      if (
        selectedAt.current !== null &&
        Math.abs(window.scrollY - selectedAt.current) < 32
      )
        return;
      selectedAt.current = null;
      const line = window.innerHeight * 0.36;
      setActive(
        Math.max(
          0,
          rows.filter((row) => row.getBoundingClientRect().top <= line).length -
            1,
        ),
      );
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  const step = steps[active];
  return (
    <section
      className="wrap block journey"
      id="cara-kerja"
      aria-label="Cara kerja Facilink"
    >
      <div className="story">
        <h2>
          Dari laporan <em>hingga perbaikan.</em>
        </h2>
        <div className="ticket">
          <div className="ticketHead">
            <Fan aria-hidden />
            <div>
              Contoh laporan<strong>Kipas kelas rusak</strong>
            </div>
          </div>
          <div className="ticketBody">
            <b>{step.status}</b>
            <p>{step.note}</p>
          </div>
        </div>
      </div>
      <ol className="timeline" ref={list}>
        {steps.map(({ title, copy }, i) => (
          <li key={title} className={i < active ? "passed" : undefined}>
            <button
              type="button"
              aria-pressed={active === i}
              onClick={() => {
                selectedAt.current = window.scrollY;
                setActive(i);
              }}
            >
              <span aria-hidden>
                {i < active ? (
                  <Check size={19} />
                ) : (
                  String(i + 1).padStart(2, "0")
                )}
              </span>
              {title}
            </button>
            <p>{copy}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
