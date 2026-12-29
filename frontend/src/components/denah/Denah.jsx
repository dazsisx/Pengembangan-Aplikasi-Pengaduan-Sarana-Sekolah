"use client";
import dynamic from "next/dynamic";
import { useRef, useState, useMemo } from "react";
import { Maximize, RotateCcw, Search, MapPin } from "lucide-react";
import { items } from "./catalog.json";
import { statusColor } from "./status";
import s from "./map.module.css";

const Scene = dynamic(() => import("./Scene"), {
  ssr: false,
  loading: () => <span className={s.notice}>Menyiapkan denah…</span>,
});
const codes = Object.keys(items);
export default function Denah({ locations, report, inspect }) {
  const root = useRef(null);
  const [code, set] = useState(""),
    [search, find] = useState(""),
    [reset, restart] = useState(0),
    [hover, over] = useState(""),
    [wide, expand] = useState(false);
  const current = items[code],
    floor = current?.floor || 0,
    room = current?.room;
  const byCode = useMemo(
    () => new Map(locations.map((r) => [r.kode_objek, r])),
    [locations],
  );
  const record = byCode.get(code);
  function pick(key) {
    set(key);
    over("");
    find("");
    inspect?.(byCode.get(key) || null);
    restart((v) => v + 1);
  }
  const term = search.toLowerCase().trim().replaceAll("_", " ");
  const results = codes.filter((k) =>
    term
      ? (items[k].name + " " + k.replaceAll("_", " "))
          .toLowerCase()
          .includes(term)
      : room
        ? items[k].room === room
        : items[k].file && (!floor || items[k].floor === floor),
  );
  function entry(k) {
    const obj = items[k],
      r = byCode.get(k);
    return (
      <button
        type="button"
        key={k}
        aria-pressed={k === code}
        onMouseEnter={() => over(k)}
        onMouseLeave={() => over("")}
        onClick={() => pick(k)}
      >
        {inspect && <i style={{ background: statusColor(r) }} />}
        {obj.name}
        <small>{obj.floor ? "Lt. " + obj.floor : "Luar"}</small>
      </button>
    );
  }
  return (
    <div ref={root} className={s.map + " " + (wide ? s.wide : "")}>
      <div className={s.bar}>
        <strong>
          <MapPin size={17} /> Denah Sekolah
        </strong>
        {["Semua", 1, 2, 3].map((n, i) => (
          <button
            type="button"
            key={n}
            aria-pressed={floor === i}
            onClick={() => pick(i ? "LANTAI_" + i : "")}
          >
            {i ? "Lantai " + n : n}
          </button>
        ))}
        <button title="Reset kamera" onClick={() => restart((v) => v + 1)}>
          <RotateCcw size={17} />
        </button>
        <button
          title="Layar penuh"
          onClick={async () => {
            if (wide) return expand(false);
            if (document.fullscreenElement) return document.exitFullscreen();
            try {
              await root.current.requestFullscreen();
            } catch {
              expand(true);
            }
          }}
        >
          <Maximize size={17} />
        </button>
      </div>
      <div className={s.body}>
        <div className={s.stage}>
          <Scene
            {...{ code, reset, hover, over, pick }}
            locations={inspect ? byCode : null}
          />
          <span className={s.hint}>
            {items[hover]?.name ||
              "Seret untuk memutar · Gulir untuk zoom · Klik kanan untuk geser"}
          </span>
        </div>
        <div className={s.side}>
          {current && (
            <div className={s.info}>
              <small>
                {current.kind} · {code}
              </small>
              <h3>{current.name}</h3>
              {record ? (
                <>
                  {inspect ? (
                    <p>
                      {record.darurat ? "Darurat · " : ""}
                      {record.aktif} laporan aktif · Detail di bawah denah
                    </p>
                  ) : (
                    <button className={s.cta} onClick={() => report(record)}>
                      Laporkan Kerusakan
                    </button>
                  )}
                </>
              ) : (
                <p>Lokasi belum terhubung atau di luar filter.</p>
              )}
              <button onClick={() => pick("")}>← Seluruh sekolah</button>
            </div>
          )}
          <label>
            <Search size={16} />
            <input
              placeholder="Cari ruang atau fasilitas"
              value={search}
              onChange={(e) => find(e.target.value)}
            />
          </label>
          <small>
            {term ? "Hasil pencarian" : room ? "Di ruangan ini" : "Ruangan"} ·{" "}
            {results.length}
          </small>
          <div className={s.list}>{results.map(entry)}</div>
        </div>
      </div>
      {inspect && (
        <div className={s.legend}>
          <i style={{ background: "#e23739" }} />
          Darurat <i style={{ background: "#ed9400" }} />
          Laporan aktif <i style={{ background: "#159478" }} />
          Tanpa laporan aktif · Warna mengikuti filter
        </div>
      )}
    </div>
  );
}
