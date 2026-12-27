"use client";
import { useState } from "react";
const steps = [
  [
    "Foto",
    "Foto bagian yang rusak.",
    "Ambil satu gambar yang jelas supaya petugas tahu kondisinya sebelum datang.",
  ],
  [
    "Kirim",
    "Kirim laporan.",
    "Pilih lokasi dan kategori, jelaskan kerusakannya, lalu periksa kembali sebelum mengirim.",
  ],
  [
    "Ditangani",
    "Pantau perbaikan.",
    "Admin memeriksa laporanmu. Setelah diverifikasi, ikuti kabar perbaikan dari petugas.",
  ],
  [
    "Selesai",
    "Cek hasil perbaikan.",
    "Jika fasilitas masih bermasalah, kamu bisa meminta pemeriksaan ulang.",
  ],
];
export function Guide() {
  const [index, set] = useState(0);
  return (
    <section id="cara" className="wrap">
      <div className="guideTitle">
        <h2>Cara lapor</h2>
        <p>Ketuk langkah untuk melihat penjelasan</p>
      </div>
      <div className="steps">
        {steps.map(([name], i) => (
          <button
            key={name}
            onClick={() => set(i)}
            aria-pressed={index === i}
            aria-controls="instruction"
          >
            <span>{i + 1}</span>
            {name}
          </button>
        ))}
      </div>
      <p id="instruction" aria-live="polite" aria-atomic="true">
        <strong>{steps[index][1]}</strong> {steps[index][2]}
      </p>
    </section>
  );
}
