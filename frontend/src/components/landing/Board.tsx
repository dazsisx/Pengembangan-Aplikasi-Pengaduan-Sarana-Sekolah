"use client";
import { useState } from "react";
const reports = [
  ["Atap bocor", "Perpustakaan", "Diperbaiki"],
  ["Proyektor buram", "Ruang XI RPL 2", "Baru masuk"],
  ["Komputer tidak menyala", "Lab komputer", "Diverifikasi"],
  ["Keran bocor", "Toilet lantai 1", "Selesai"],
];
export function Board() {
  const [filter, set] = useState("Semua");
  return (
    <section id="pantau" className="wrap pad">
      <h2>Papan laporan</h2>
      <p>Pilih status untuk menyaring. Data ini hanya contoh.</p>
      <div className="filters">
        {["Semua", "Baru masuk", "Diperbaiki", "Selesai"].map((s) => (
          <button key={s} aria-pressed={filter === s} onClick={() => set(s)}>
            {s}
          </button>
        ))}
      </div>
      <div className="cards" aria-live="polite">
        {reports.map(([issue, room, status], i) =>
          filter === "Semua" || filter === status ? (
            <article key={filter + i}>
              <small>FL-000{i + 1}</small>
              <h3>{issue}</h3>
              <p>{room}</p>
              <b data-status={status}>{status}</b>
            </article>
          ) : null,
        )}
      </div>
    </section>
  );
}
