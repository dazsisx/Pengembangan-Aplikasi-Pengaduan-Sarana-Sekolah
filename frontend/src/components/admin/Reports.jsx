import Denah, { ReportRoute } from "../denah/Denah";
import { useState } from "react";
import {
  Badge,
  Table,
  Pager,
  Field,
  cap,
  code,
  date,
  request,
  Loading,
  colors,
  priorities,
  query,
  useData,
  useOptions,
} from "./ui";

function History({ params, go, version }) {
  const [page, set] = useState(1);
  const { data, error } = useData(
    "admin/penugasan?" + query({ ...params, page }),
    version,
  );
  return data ? (
    <>
      <Table
        columns={[
          "Waktu",
          "Petugas",
          "Prioritas",
          "Catatan internal",
          "Laporan",
        ]}
        rows={data.map((r) => [
          date(r.dibuat),
          r.petugas,
          cap(r.prioritas),
          r.catatan,
          <button key="detail" onClick={() => go("Detail", r.laporan_id)}>
            {r.judul}
          </button>,
        ])}
      />
      <Pager page={page} set={set} rows={data} />
    </>
  ) : (
    <Loading error={error} />
  );
}
function Board({ filters, go, version, staff }) {
  return (
    <>
      <div className="board">
        {["diverifikasi", "diproses", "selesai"].map((status) => (
          <Column key={status} {...{ status, go, filters, version }} />
        ))}
      </div>
      <Table
        columns={["Petugas", "Tugas aktif"]}
        rows={staff.map((s) => [s.nama, s.tugas_aktif])}
      />
      <h2>Riwayat penugasan</h2>
      <History
        params={{ petugas_id: filters.petugas_id }}
        go={go}
        version={version}
      />
    </>
  );
}
function Column({ status, go, filters, version }) {
  const [page, set] = useState(1);
  const { data, error } = useData(
    "laporan?" + query({ ...filters, status, page }),
    version,
  );
  return (
    <div>
      <h2>{cap(status)}</h2>
      {!data ? (
        <Loading error={error} />
      ) : data.length ? (
        data.map((r) => (
          <button key={r.id} className="k" onClick={() => go("Detail", r.id)}>
            {code(r)} · {r.judul}
            <br />
            <span>
              {r.lokasi} · {cap(r.prioritas)}
              <br />
              {r.petugas || "Belum ditugaskan"}
            </span>
          </button>
        ))
      ) : (
        "Tidak ada laporan."
      )}
      <Pager page={page} set={set} rows={data} />
    </div>
  );
}
function MapView({ filters, go, version }) {
  const { data, error } = useData("peta?" + query(filters), version);
  const [selected, set] = useState(null);
  const room = selected && data?.find((r) => r.id === selected.id);
  const [page, paginate] = useState(1);
  const reports = useData(
    room && "laporan?lokasi_id=" + room.id + "&page=" + page,
    version,
  );
  if (!data) return <Loading error={error} />;
  return (
    <>
      <Denah
        locations={data}
        inspect={(r) => {
          set(r);
          paginate(1);
        }}
      />
      <details>
        <summary>Semua lokasi hasil filter ({data.length})</summary>
        <div className="grid">
          {data.map((r) => (
            <button
              key={r.id}
              onClick={() => {
                set(r);
                paginate(1);
              }}
            >
              {r.nama} · {r.aktif} aktif {r.darurat && " · Darurat"}
            </button>
          ))}
        </div>
      </details>
      {room && (
        <section className="k">
          <h2>{room?.nama || "Ruangan"}</h2>
          {room &&
            (!reports.data ? (
              <Loading error={reports.error} />
            ) : reports.data.length ? (
              reports.data.map((r) => (
                <button
                  className="line"
                  key={r.id}
                  onClick={() => go("Detail", r.id)}
                >
                  {r.judul}
                  <Badge value={r.status} />
                </button>
              ))
            ) : (
              "Tidak ada laporan."
            ))}
          <Pager page={page} set={paginate} rows={reports.data} />
        </section>
      )}
    </>
  );
}
export default function Reports({ arg = {}, go, view, version }) {
  const [f, set] = useState(arg),
    [page, paginate] = useState(1);
  const board = view === "Penugasan",
    map = view === "Denah Sekolah";
  const opts = useOptions(
    map
      ? "gedung lantai"
      : board
        ? "petugas lokasi"
        : "kategori petugas lokasi lantai gedung",
    version,
  );
  const { data, error } = useData(
    !board && !map ? "laporan?" + query({ ...f, page }) : null,
    version,
  );
  const fields = map
    ? ["cari", "gedung_id", "lantai_id"]
    : board
      ? ["petugas_id", "lokasi_id"]
      : [
          "siswa",
          "nis",
          "tanggal",
          "dari",
          "sampai",
          "bulan",
          "tahun",
          "kategori_id",
          "gedung_id",
          "lantai_id",
          "lokasi_id",
          "status",
          "prioritas",
          "petugas_id",
        ];
  const labels = {
    cari: "Cari ruangan",
    nis: "NIS",
    siswa: "Nama siswa",
    lokasi_id: "Ruangan",
  };
  function change(k, value) {
    const dates = ["tanggal", "dari", "sampai", "bulan", "tahun"];
    const next = { ...f, [k]: value };
    if (dates.includes(k))
      for (const other of dates)
        if (
          k !== other &&
          ![k, other].every((x) => ["dari", "sampai"].includes(x))
        )
          delete next[other];
    set(next);
    paginate(1);
  }
  const q = query(f);
  return (
    <>
      <div className="k grid">
        {fields.map((k) => (
          <Field
            key={k}
            label={labels[k] || cap(k.split("_")[0])}
            value={f[k] ?? ""}
            onChange={(e) => change(k, e.target.value)}
            options={
              k === "status"
                ? Object.keys(colors)
                : k === "prioritas"
                  ? priorities
                  : k.endsWith("_id")
                    ? opts[k.split("_")[0]] || []
                    : null
            }
            type={
              ["tanggal", "dari", "sampai"].includes(k)
                ? "date"
                : k === "bulan"
                  ? "month"
                  : "text"
            }
          />
        ))}
        <button
          onClick={() => {
            set({});
            paginate(1);
          }}
        >
          Reset filter
        </button>
      </div>
      {opts.error && <Loading error={opts.error} />}
      {map ? (
        <MapView key={q} filters={f} go={go} version={version} />
      ) : board ? (
        <Board
          key={q}
          filters={f}
          go={go}
          staff={opts.petugas || []}
          version={version}
        />
      ) : !data ? (
        <Loading error={error} />
      ) : (
        <>
          {view === "Rekap Laporan" && (
            <div className="row">
              {["pdf", "xlsx"].map((format) => (
                <a
                  key={format}
                  href={"/admin/api/admin/rekap?format=" + format + "&" + q}
                  download
                >
                  Ekspor {format === "pdf" ? "PDF" : "Excel"}
                </a>
              ))}
            </div>
          )}
          <Table
            columns={[
              "ID",
              "Laporan",
              "Pelapor",
              "Lokasi",
              "Prioritas",
              "Status",
              "Aksi",
            ]}
            rows={data.map((r) => [
              code(r),
              <strong key="title">{r.judul}</strong>,
              r.siswa,
              r.lokasi,
              r.prioritas === "darurat" ? (
                <Badge key="urgent" value="darurat" />
              ) : (
                cap(r.prioritas)
              ),
              <Badge key="status" value={r.status} />,
              <button key="detail" onClick={() => go("Detail", r.id)}>
                Detail
              </button>,
            ])}
          />
          <Pager page={page} rows={data} set={paginate} />
        </>
      )}
    </>
  );
}

function Photos({ urls = [] }) {
  return urls.length
    ? urls.map((url) => (
        <a
          key={url}
          href={url}
          target="_blank"
          rel="noreferrer"
          style={{ backgroundImage: 'url("' + url + '")' }}
          className="photo"
        >
          Lihat foto
        </a>
      ))
    : "Belum ada foto.";
}
export function Detail({ arg: id, run, go, version }) {
  const map = useData("peta", version);
  const path = "laporan/" + id;
  const { data: r, error } = useData(path, version);
  const staff = useOptions("petugas", version);
  const [text, set] = useState("");
  const [files, upload] = useState([]);
  if (!r)
    return (
      <>
        <button onClick={() => go("Laporan")}>Kembali</button>
        <Loading error={error} />
      </>
    );
  const waiting = r.status === "menunggu",
    assign = ["diverifikasi", "diproses"].includes(r.status);
  function edit(fields) {
    run(
      () => request("admin/" + path, "PATCH", fields),
      () => set(""),
    );
  }
  function send(action, status) {
    run(
      () => {
        const pesan = text.trim();
        if (!pesan) throw Error("Isi pesan atau alasan terlebih dahulu.");
        if (!status) return request(path + "/" + action, "POST", { pesan });
        const form = new FormData();
        form.set("status", status);
        form.set("pesan", pesan);
        if (status === "selesai") {
          if (!files.length) throw Error("Pilih foto hasil perbaikan.");
          for (const file of files) form.append("foto", file);
        }
        return request(path + "/status", "PATCH", form);
      },
      () => set(""),
    );
  }
  const reviews = r.histori.filter((h) => h.rating);
  return (
    <>
      <button style={{ alignSelf: "start" }} onClick={() => go("Laporan")}>
        Kembali ke laporan
      </button>
      {map.data ? (
        <ReportRoute
          location={map.data.find(
            (row) => String(row.id) === String(r.lokasi_id),
          )}
        />
      ) : (
        <Loading error={map.error} />
      )}
      <div className="split detail">
        <div className="stack">
          <section className="k">
            <Badge value={r.status} />
            <h2>
              {code(r)}: {r.judul}
            </h2>
            <p>{r.deskripsi}</p>
            {r.siswa} (NIS {r.nis}) · {date(r.dibuat)}
            <p>
              {r.kategori} · {r.lokasi} · {r.dukungan} dukungan
            </p>
            <div className="grid">
              <div>
                <h2>Sebelum</h2>
                <Photos urls={r.foto} />
              </div>
              <div>
                <h2>Sesudah</h2>
                <Photos urls={r.sesudah} />
              </div>
            </div>
          </section>
          <section className="k">
            <h2>Timeline</h2>
            {r.histori.map((h) => (
              <div key={h.id} className="event">
                <strong>
                  {h.nama} · {date(h.dibuat)}
                </strong>
                <p>
                  {cap(h.status)} · {h.pesan}
                </p>
                {h.foto?.length > 0 && <Photos urls={h.foto} />}
              </div>
            ))}
          </section>
          <section className="k">
            <h2>Rating dan ulasan siswa</h2>
            {reviews.map((h) => (
              <p key={h.id}>
                {h.rating}/5 · {h.komentar} ·{" "}
                {h.beres ? "Sudah beres" : "Periksa ulang"}
              </p>
            ))}
            {!reviews.length && "Belum ada ulasan."}
          </section>
        </div>
        <section className="k stack">
          <h2>Tindakan admin</h2>
          <Field
            label="Prioritas"
            options={priorities}
            required
            value={r.prioritas}
            disabled={!waiting && !assign}
            onChange={(e) =>
              e.target.value && edit({ prioritas: e.target.value })
            }
          />
          <Field
            label="Petugas (opsional)"
            options={staff.petugas?.filter((p) => p.aktif) || []}
            disabled={!assign}
            placeholder="Belum ditugaskan"
            value={r.petugas_id ?? ""}
            onChange={(e) => edit({ petugas_id: e.target.value || null })}
          />
          {staff.error}
          <label>
            Umpan balik, alasan, atau catatan
            <textarea
              value={text}
              onChange={(e) => set(e.target.value)}
              rows={4}
            />
          </label>
          <div className="row">
            <button onClick={() => send("umpan-balik")}>
              Kirim umpan balik
            </button>
            {(waiting || assign) && (
              <button
                disabled={!text.trim()}
                onClick={() =>
                  edit({ prioritas: r.prioritas, catatan: text.trim() })
                }
              >
                Catatan internal
              </button>
            )}
            {assign && (
              <button
                disabled={r.minta_bukti}
                onClick={() => send("minta-bukti")}
              >
                {r.minta_bukti ? "Menunggu bukti" : "Minta bukti"}
              </button>
            )}
          </div>
          {waiting && (
            <>
              <button
                className="primary"
                onClick={() => send(null, "diverifikasi")}
              >
                Verifikasi
              </button>
              <button onClick={() => send(null, "ditolak")}>Tolak</button>
            </>
          )}
          {r.status === "diverifikasi" && (
            <button className="primary" onClick={() => send(null, "diproses")}>
              Mulai proses
            </button>
          )}
          {r.status === "diproses" && (
            <>
              <Field
                label="Foto hasil perbaikan (wajib)"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => upload([...e.target.files])}
              />
              <button className="primary" onClick={() => send(null, "selesai")}>
                Selesaikan laporan
              </button>
            </>
          )}
        </section>
      </div>
      <History params={{ laporan_id: id }} go={go} version={version} />
    </>
  );
}
