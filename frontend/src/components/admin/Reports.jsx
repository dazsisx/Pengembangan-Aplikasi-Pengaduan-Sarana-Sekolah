import { DelayForm, readDelay } from "./DelayForm";
import { staffOptions } from "./recommend.mjs";
import { Upload } from "../ui/Upload";
import Denah, { ReportRoute } from "../denah/Denah";
import { useWibRefresh } from "../useWibRefresh";
import { VendorInfo, VendorForm, readVendor } from "./Vendor";
import { useRef, useState } from "react";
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

function handling(r) {
  if (r.penanganan === "tunda") return "Penugasan ditunda";
  if (r.penanganan === "eksternal") return "Teknisi eksternal";
}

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
          r.rencana ? <VendorInfo key="plan" plan={r.rencana} /> : r.petugas,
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
              {handling(r) || r.petugas || "Belum ditugaskan"}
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
function Rename({ kind, id, name, run, label }) {
  return (
    <form
      className="row"
      onSubmit={(e) => {
        e.preventDefault();
        const nama = new FormData(e.currentTarget).get("nama").trim();
        if (nama && nama !== name)
          run(() => request("admin/" + kind + "/" + id, "PATCH", { nama }));
      }}
    >
      <Field
        label={label}
        name="nama"
        required
        maxLength={120}
        defaultValue={name}
      />
      <button type="submit">
        Simpan nama {kind === "lokasi" ? "lokasi" : "gedung"}
      </button>
    </form>
  );
}
function MapView({ filters, go, version, run }) {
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
          <h2>{room.nama}</h2>
          <Rename
            key={"l" + room.id + room.nama}
            kind="lokasi"
            id={room.id}
            name={room.nama}
            run={run}
            label="Nama ruangan atau fasilitas"
          />
          {room.gedung_id && (
            <Rename
              key={"g" + room.gedung_id + room.gedung}
              kind="gedung"
              id={room.gedung_id}
              name={room.gedung}
              run={run}
              label="Nama gedung"
            />
          )}
          <h3>Laporan lokasi ini</h3>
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
export default function Reports({
  arg = {},
  go,
  view,
  version,
  run,
  map = false,
}) {
  const [f, set] = useState(arg),
    [page, paginate] = useState(1);
  const board = view === "Penugasan";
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
        <MapView run={run} key={q} filters={f} go={go} version={version} />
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
              <div key="status"><Badge value={r.status} /> {handling(r)}</div>,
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
  const { day, refresh } = useWibRefresh();
  const staff = useOptions("petugas", version + "-" + refresh);
  const [text, set] = useState("");
  const [files, upload] = useState([]);
  const [mode, changeMode] = useState("internal");
  const planForm = useRef(null);
  const [selection, choose] = useState(null);
  const pendingStaff = selection?.day === day ? selection.id : null;
  const [assignmentError, showError] = useState("");
  const [photoError, warn] = useState("");
  if (!r)
    return (
      <>
        <button onClick={() => go("Laporan")}>Kembali</button>
        <Loading error={error} />
      </>
    );
  const waiting = r.status === "menunggu",
    assign = ["diverifikasi", "diproses"].includes(r.status);
  function plan() {
    return { rencana: mode === "tunda" ? readDelay(planForm.current) : readVendor(planForm.current) };
  }
  function savePlan() {
    if (planForm.current && !planForm.current.reportValidity()) return;
    run(() => request("admin/" + path, "PATCH", plan()), () => {
      changeMode("internal");
      showError("");
    });
  }
  function edit(fields) {
    run(
      () => request("admin/" + path, "PATCH", fields),
      () => {
        if ("petugas_id" in fields) showError("");
        else set("");
      },
    );
  }
  function send(action, status) {
    if (status === "diverifikasi" && planForm.current && !planForm.current.reportValidity()) return;
    run(
      async () => {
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
        const task = status !== "diverifikasi" ? null
          : mode !== "internal" ? plan()
          : pendingStaff && options.some((p) => p.id === pendingStaff)
            ? { petugas_id: pendingStaff } : null;
        await request(path + "/status", "PATCH", form);
        if (task) {
          try {
            await request("admin/" + path, "PATCH", task);
            changeMode("internal");
          } catch {
            showError("Laporan sudah diverifikasi, tetapi penugasan gagal. Periksa data dan simpan lagi.");
          }
        }
      },
      () => {
        set("");
        if (status === "selesai") {
          upload([]);
          warn("");
        }
      },
    );
  }
  const completion = r.histori.findLast((h) => h.status === "selesai");
  const remaining = 3 - (r.sesudah?.length || 0);
  function appendPhotos() {
    const form = new FormData();
    form.set("penyelesaian_id", completion.id);
    files.forEach((file) => form.append("foto", file));
    run(
      () => request(path + "/foto-sesudah", "POST", form),
      () => {
        upload([]);
        warn("");
      },
    );
  }
  const location = map.data?.find(
    (row) => String(row.id) === String(r.lokasi_id),
  );
  const { recommended, options } = staffOptions(staff.petugas, r.kategori, {
    ...r,
    kode_objek: location?.kode_objek ?? r.kode_objek,
  });
  const reviews = r.histori.filter((h) => h.rating);
  return (
    <>
      <button style={{ alignSelf: "start" }} onClick={() => go("Laporan")}>
        Kembali ke laporan
      </button>
      {map.data ? (
        <ReportRoute
          locations={map.data}
          location={location}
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
                {waiting || r.status === "diverifikasi" ? (
                  <small>
                    Unggah foto hasil perbaikan saat laporan diproses.
                  </small>
                ) : null}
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
          <VendorInfo plan={r.rencana} />
          {assign && r.penanganan && (
            <button onClick={() => edit({ petugas_id: null })}>
              {r.penanganan === "tunda" ? "Lanjutkan penugasan" : "Lepas teknisi eksternal"}
            </button>
          )}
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
          {waiting || assign ? (
            <div
              role="group"
              aria-label="Pilih petugas"
              className="staffPicker"
            >
              {staff.petugas && !recommended.length && (
                <p role="status">Belum ada petugas internal yang hadir dengan keahlian sesuai laporan ini.</p>
              )}
              <label>Jenis penanganan
                <select value={mode} onChange={(e) => {
                  changeMode(e.target.value);
                  choose(null);
                }}>
                  <option value="internal">{r.penanganan ? "Pilih petugas pengganti" : "Petugas internal"}</option>
                  <option value="eksternal">Teknisi eksternal</option>
                  {r.status !== "diproses" && <option value="tunda">Tunda penugasan</option>}
                </select>
              </label>
              {mode === "internal" ? <>
              <strong>Petugas (opsional)</strong>
              {options.map((p) => {
                const selected =
                  (waiting ? pendingStaff : r.petugas_id) === p.id;
                return (
                  <button
                    type="button"
                    key={p.id}
                    aria-pressed={selected}
                    onClick={() =>
                      waiting
                        ? choose(selected ? null : { day, id: p.id })
                        : edit({ petugas_id: selected ? null : p.id })
                    }
                  >
                    <span>
                      {selected && "✓ "}
                      {p.nama} · {p.tugas_aktif ?? 0} tugas aktif
                    </span>
                    {recommended.includes(p) && (
                      <span className="match">
                        {p === recommended[0] ? "Rekomendasi utama" : "Alternatif"}
                      </span>
                    )}
                  </button>
                );
              })}
              {assign &&
                staff.petugas?.some(
                  (p) => p.id === r.petugas_id && p.hadir !== true,
                ) && (
                  <div role="status">
                    <p>
                      {r.petugas} belum dikonfirmasi hadir hari ini. Pilih pengganti atau lepas
                      penugasan.
                    </p>
                    <button onClick={() => edit({ petugas_id: null })}>
                      Lepas penugasan
                    </button>
                  </div>
                )}
              {waiting &&
                pendingStaff &&
                !options.some((p) => p.id === pendingStaff) && (
                  <p role="status">
                    Petugas pilihan tidak tersedia. Pilih kembali atau
                    verifikasi tanpa petugas.
                  </p>
                )}
              {staff.petugas && !options.length && (
                <p>Tidak ada petugas aktif yang hadir.</p>
              )}
              {options.length > 0 && (
                <p>
                  {waiting ? "Pilihan disimpan saat verifikasi. " : ""}Klik nama
                  lain untuk mengganti atau klik lagi untuk membatalkan pilihan.
                </p>
              )}
              </> : <>
                {mode === "eksternal"
                  ? <VendorForm formRef={planForm} plan={r.penanganan === "eksternal" ? r.rencana : undefined} />
                  : <DelayForm
                      formRef={planForm}
                      plan={r.penanganan === "tunda" ? r.rencana : null}
                    />}
                {waiting ? <p>Pilihan disimpan saat verifikasi.</p> : (
                  <button type="button" onClick={savePlan}>
                    {mode === "tunda"
                      ? (r.penanganan === "tunda" ? "Perbarui penundaan" : "Tunda penugasan")
                      : "Simpan teknisi eksternal"}
                  </button>
                )}
                {assign && (r.petugas_id || r.penanganan) && <small>Menyimpan pilihan ini menggantikan penugasan sebelumnya.</small>}
              </>}
              {assignmentError && <p role="alert">{assignmentError}</p>}
            </div>
          ) : (
            <p>Petugas · {handling(r) || r.petugas || "Belum ditugaskan"}</p>
          )}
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
            <button className="primary" disabled={r.penanganan === "tunda" || mode !== "internal"} onClick={() => send(null, "diproses")}>
              Mulai proses
            </button>
          )}
          {(r.status === "diproses" ||
            (r.status === "selesai" && completion && remaining > 0)) && (
            <div className="stack repairPhotos">
              <h3>
                {r.status === "diproses"
                  ? "Foto hasil perbaikan"
                  : "Tambah foto sesudah"}
              </h3>
              <Upload
                files={files}
                set={upload}
                tell={warn}
                required={r.status === "diproses"}
                limit={r.status === "diproses" ? 3 : remaining}
              />
              {photoError && <p role="alert">{photoError}</p>}
              {r.status === "diproses" ? (
                <button
                  className="primary" disabled={mode !== "internal"}
                  onClick={() => send(null, "selesai")}
                >
                  Selesaikan laporan
                </button>
              ) : (
                <button
                  disabled={!files.length}
                  className="primary"
                  onClick={appendPhotos}
                >
                  Simpan foto sesudah
                </button>
              )}
            </div>
          )}
        </section>
      </div>
      <History params={{ laporan_id: id }} go={go} version={version} />
    </>
  );
}
