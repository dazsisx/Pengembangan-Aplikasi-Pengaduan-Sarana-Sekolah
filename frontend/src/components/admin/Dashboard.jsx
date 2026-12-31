import { activity } from "./ui";
import { useState } from "react";
import { Mascot } from "./Artwork";
import { Badge, colors, cap, code, date, useData, Loading } from "./ui";

function Bars({ title, items }) {
  const max = Math.max(1, ...items.map((i) => i.n));
  return (
    <section className="k">
      <h2>{title}</h2>
      {items.map(({ name, n, color }) => (
        <div className="bar" key={name}>
          <span>{name}</span>
          <div>
            <div
              style={{
                background: color || "#14284B",
                width: (n / max) * 100 + "%",
              }}
            />
          </div>
          <strong>{n}</strong>
        </div>
      ))}
      {!items.length && "Belum ada laporan."}
    </section>
  );
}
export default function Dashboard({ go, version, admin }) {
  const [month, set] = useState(""),
    [period, toggle] = useState("week");
  const q = "?bulan=" + month;
  const { data: d, error } = useData(
    "admin/dashboard" + (month ? q : ""),
    version,
  );
  const waiting = useData(
    "laporan?status=menunggu" + (month ? "&bulan=" + month : ""),
    version,
  );
  if (!d) return <Loading error={error} />;
  const open = (r) => go("Detail", r.id);
  const active = d.status.menunggu + d.status.diverifikasi + d.status.diproses;
  const actions = [
    ...new Map(
      [...d.mendesak, ...(waiting.data || []), ...d.terbaru]
        .filter((r) => !["selesai", "ditolak"].includes(r.status))
        .map((r) => [r.id, r]),
    ).values(),
  ].slice(0, 4);
  const trend = d.tren.filter((t) => t.periode === period).slice(-6);
  const max = Math.max(1, ...trend.map((t) => t.jumlah));
  const months = Array.from({ length: 24 }, (_, i) => {
    const now = new Date();
    return new Date(Date.UTC(now.getFullYear(), now.getMonth() - i, 1));
  });
  return (
    <>
      <section className="welcome">
        <div className="row">
          <Mascot />
          <div>
            <strong>Halo, {admin}!</strong>
            <br />
            Ada {active} laporan yang menunggu tindakanmu.
          </div>
        </div>
        <label>
          Periode{" "}
          <select value={month} onChange={(e) => set(e.target.value)}>
            <option value="">Semua waktu</option>
            {months.map((m) => (
              <option key={m.toISOString()} value={m.toISOString().slice(0, 7)}>
                {m.toLocaleDateString("id-ID", {
                  month: "long",
                  year: "numeric",
                })}
              </option>
            ))}
          </select>
        </label>
      </section>
      {d.terlambat != null && (
        <section className={d.terlambat ? "k urgent" : "k"}>
          <strong style={{ color: d.terlambat ? "#b42318" : undefined }}>
            {d.terlambat} laporan melewati estimasi penanganan
          </strong>
          {d.terlambat > 0 && (
            <div>Buka Notifikasi untuk menindaklanjuti penundaan dan perbaikan teknisi eksternal.</div>
          )}
        </section>
      )}
      <div className="grid">
        {[
          ["Total laporan", "", d.total],
          ["Menunggu verifikasi", "menunggu"],
          ["Sedang diproses", "diproses"],
          ["Selesai", "selesai"],
          ["Ditolak", "ditolak"],
          ["Rata-rata rating", "rating", d.rating ?? "—"],
        ].map(([label, s, n]) => (
          <button
            className="k stat"
            key={s}
            style={{
              borderBottomColor: colors[s] || (s ? "#F5B80C" : "#14284B"),
            }}
            onClick={() =>
              s === "rating"
                ? go("Ulasan")
                : go("Laporan", { status: s, bulan: month })
            }
          >
            {label}
            <strong>{n ?? d.status[s]}</strong>
          </button>
        ))}
      </div>
      <div className="split">
        <section className="k">
          <h2>Perlu tindakan</h2>
          {actions.map((r) => (
            <button key={r.id} className="line" onClick={() => open(r)}>
              <span>
                <strong>{r.judul}</strong>
                <br />
                {r.lokasi}, prioritas {cap(r.prioritas)}
              </span>
              <Badge value={r.status} />
            </button>
          ))}
          {!active && "Tidak ada laporan aktif."}
          {active > actions.length && (
            <button onClick={() => go("Laporan", { bulan: month })}>
              Lihat semua laporan
            </button>
          )}
        </section>
        <section className="k urgent">
          <h2>Darurat</h2>
          {!d.mendesak.some((r) => r.prioritas === "darurat") &&
            "Tidak ada laporan darurat."}
          {d.mendesak
            .filter((r) => r.prioritas === "darurat")
            .map((r) => (
              <button key={r.id} onClick={() => open(r)}>
                {r.judul}
                <br />
                <span>{r.lokasi}</span>
              </button>
            ))}
          <h2>Aktivitas admin terbaru</h2>
          {d.aktivitas_terbaru.slice(0, 3).map((x) => (
            <p key={x.id}>
              {date(x.dibuat)} · {x.admin} · {activity(x.aksi)}
            </p>
          ))}
        </section>
      </div>
      <div className="charts">
        <section className="k">
          <div className="row">
            <h2>Tren laporan</h2>
            <button
              onClick={() => toggle(period === "week" ? "month" : "week")}
            >
              Lihat {period === "week" ? "bulanan" : "mingguan"}
            </button>
          </div>
          <div className="trend">
            {!trend.length && "Belum ada laporan."}
            {trend.map((t) => (
              <div key={t.awal}>
                <strong>{t.jumlah}</strong>
                <div style={{ height: (100 * t.jumlah) / max }} />
                {new Date(t.awal).toLocaleDateString("id-ID", {
                  day: period === "week" ? "numeric" : undefined,
                  month: "short",
                })}
              </div>
            ))}
          </div>
        </section>
        {["kategori", "lokasi"].map((k) => (
          <Bars
            key={k}
            title={k === "kategori" ? "Kategori" : "Lokasi terbanyak"}
            items={d[k].map((i) => ({ name: i[k], n: i.jumlah }))}
          />
        ))}
        <Bars
          title="Status"
          items={Object.entries(colors).map(([s, color]) => ({
            name: cap(s),
            color,
            n: d.status[s],
          }))}
        />
        <section className="k">
          <h2>Laporan terbaru</h2>
          {d.terbaru.map((r) => (
            <button className="line" key={r.id} onClick={() => open(r)}>
              <span>
                <strong>{code(r)}</strong> {r.judul}, {date(r.dibuat)}
              </span>
            </button>
          ))}
        </section>
      </div>
    </>
  );
}
