"use client";
import { useState } from "react";
import { reports } from "./examples";
export function Board() {
  const [filter, set] = useState("Semua");
  return (
    <section id="pantau" className="wrap pad">
      <h2>Papan laporan</h2>
      <p>Semua data laporan di sini adalah contoh.</p>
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
              <small>Contoh · 0{i + 1}</small>
              <h3>{issue}</h3>
              <p>{room}</p>
              <b>{status}</b>
            </article>
          ) : null,
        )}
      </div>
    </section>
  );
}
