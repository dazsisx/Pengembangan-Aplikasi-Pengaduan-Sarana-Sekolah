"use client";
import { useState } from "react";
import { Camera, Send, Wrench, Check } from "lucide-react";
const steps = [
  [
    "Foto",
    "Ambil foto bagian yang rusak dari jarak aman. Hindari wajah teman dan data pribadi.",
    Camera,
  ],
  [
    "Kirim",
    "Pilih lokasi dan kategori, lalu ceritakan apa yang rusak. Periksa kembali sebelum mengirim.",
    Send,
  ],
  [
    "Ditangani",
    "Admin memeriksa laporan. Setelah diverifikasi, kamu bisa mengikuti kabar perbaikan dari petugas.",
    Wrench,
  ],
  [
    "Selesai",
    "Cek hasil perbaikan. Jika masih bermasalah, kamu bisa meminta pemeriksaan ulang.",
    Check,
  ],
] as const;
export function Guide() {
  const [index, set] = useState(0);
  return (
    <section id="cara" className="wrap pad">
      <h2>Cara lapor</h2>
      <div className="steps">
        {steps.map(([name, , Icon], i) => (
          <button key={name} onClick={() => set(i)} aria-pressed={index === i}>
            <Icon />
            {name}
          </button>
        ))}
      </div>
      <div className="instruction" aria-live="polite">
        <b>0{index + 1}</b>
        <p>{steps[index][1]}</p>
      </div>
    </section>
  );
}
