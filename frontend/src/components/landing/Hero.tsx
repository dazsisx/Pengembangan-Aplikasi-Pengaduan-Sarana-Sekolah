"use client";
import { MobileLink, mobileUrl } from "./MobileLink";
import Image from "next/image";
import { useState, useRef } from "react";
import {
  ArrowDown,
  X,
  Pause,
  Play,
  MapPin,
  Plus,
  MousePointerClick,
} from "lucide-react";
import { school, reports } from "./examples";
export function Hero() {
  const [idx, select] = useState(0);
  const [paused, pause] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [issue, room, status] = reports[idx];
  return (
    <>
      <section className="hero">
        <div className="wrap split">
          <div>
            <div className="schoolName">
              <MapPin size={18} />
              {school}
            </div>
            <h1>
              Ada yang
              <br />
              rusak?
              <br />
              <span>
                Tunjuk, lapor,
                <br />
                beres.
              </span>
            </h1>
            <p>
              Siswa dan guru bisa melaporkan fasilitas yang rusak. Petugas
              sarpras menanganinya, kamu bisa pantau hasilnya.
            </p>
            <div className="actions">
              {mobileUrl && (
                <a className="btn scanLink" href="#hp">
                  Scan QR <ArrowDown />
                </a>
              )}
              <MobileLink />
              <a href="#pantau">Lihat papan laporan</a>
            </div>
          </div>
          <div>
            <div className="map">
              <Image
                src="/gedung.svg"
                width={680}
                height={485}
                alt="Ilustrasi sekolah dengan empat lokasi contoh"
                preload
              />
              {reports.map(([title, place], i) => (
                <button
                  key={title}
                  className="pin"
                  aria-label={"Contoh di " + place}
                  onClick={() => {
                    select(i);
                    dialog.current?.showModal();
                  }}
                >
                  <Plus />
                </button>
              ))}
            </div>
            <p className="hint">
              <MousePointerClick /> Pilih titik untuk melihat contoh laporan
            </p>
          </div>
        </div>
        <dialog ref={dialog} aria-label="Slip laporan contoh">
          <button
            className="close"
            aria-label="Tutup"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
          <small>Contoh laporan · 0{idx + 1}</small>
          <h3>{issue}</h3>
          {room}
          <strong className="stamp">{status}</strong>
        </dialog>
      </section>
      <div className={"ticker " + (paused ? "paused" : "")}>
        <button
          aria-label={paused ? "Jalankan teks" : "Jeda teks"}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
        <div>
          {[0, 1].map((i) => (
            <div key={i} aria-hidden={i === 1}>
              {[
                "Meja goyah",
                "Keran bocor",
                "Pintu macet",
                "Lampu padam",
                "Atap bocor",
                "Kipas rusak",
                "Kaca retak",
                "Kursi patah",
              ].map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
