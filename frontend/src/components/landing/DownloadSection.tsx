"use client";
import { useState } from "react";
import { Camera } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { MobileLink, mobileUrl } from "./MobileLink";

// Decorative blocks only. No encoded location or URL.
function SamplePattern() {
  return (
    <svg viewBox="-2 -2 29 29" fill="currentColor" aria-hidden="true">
      {Array.from({ length: 625 }, (_, i) => {
        const x = i % 25,
          y = Math.floor(i / 25);
        if ((x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16))
          return null;
        return (i * 73 + i * i * 17) % 101 < 48 ? (
          <rect key={i} x={x} y={y} width="1" height="1" />
        ) : null;
      })}
      {["0 0", "18 0", "0 18"].map((pos) => (
        <path
          key={pos}
          transform={`translate(${pos})`}
          fillRule="evenodd"
          d="M0 0h7v7H0zM1 1h5v5H1zM2 2h3v3H2z"
        />
      ))}
    </svg>
  );
}
const items = ["Kipas", "Lampu", "Meja"];
const notes = [
  "Kipas tidak mau berputar",
  "Lampu tidak menyala",
  "Kaki meja patah",
];
export function Phone() {
  const [item, choose] = useState(0);
  const [sent, send] = useState(false);
  const [photo, setPhoto] = useState(false);
  return (
    <section id="hp">
      <div className="wrap split pad">
        <div>
          <h2>Scan, lalu buka di HP.</h2>
          <p className="scanText">
            Arahkan kamera HP ke kode QR untuk membuka FaciLink versi mobile.
            Foto kerusakan dan kirim laporan langsung dari ponselmu.
          </p>
          {!mobileUrl && <strong>Versi mobile FaciLink segera hadir.</strong>}
          <MobileLink />
        </div>
        <div className="demo">
          <div className="poster">
            <b>FaciLink di HP</b>
            <div className="qr">
              {mobileUrl ? (
                <QRCodeSVG
                  value={mobileUrl}
                  marginSize={4}
                  size={200}
                  fgColor="#14284B"
                  title="Buka FaciLink versi mobile"
                />
              ) : (
                <SamplePattern />
              )}
            </div>
            Scan untuk versi mobile
            {!mobileUrl && <small>QR contoh</small>}
          </div>
          <form
            className="phone"
            aria-label="Simulasi laporan"
            onSubmit={(e) => {
              e.preventDefault();
              send(true);
            }}
            onChange={() => send(false)}
          >
            <h3>Lapor kerusakan</h3>
            <div className="location">
              <small>Lokasi</small>Ruang XI RPL 2
            </div>
            <label className="camera">
              <Camera size={32} />
              {photo ? "Foto dipilih" : "Ambil foto"}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => setPhoto(!!e.target.files?.length)}
              />
            </label>
            <div className="choices">
              {items.map((name, i) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={item === i}
                  onClick={() => {
                    choose(i);
                    send(false);
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
            <input
              aria-label="Keterangan contoh"
              key={item}
              placeholder={notes[item]}
            />
            <small role="status">
              {sent ? "Simulasi selesai. Data tidak dikirim." : ""}
            </small>
            <button className="submit">Kirim laporan</button>
          </form>
        </div>
      </div>
    </section>
  );
}
