import DelayInfo from "../DelayInfo";
import { facilityTitle } from "./facility";
import { suggestTitle } from "./title.mjs";
import { categoryFor } from "./category.mjs";
import { useState } from "react";
import Image from "next/image";
import { Empty } from "./Artwork";
import {
  api,
  useResource,
  Loading,
  Select,
  Status,
  Progress,
  Pager,
  date,
  cap,
  number,
  query,
  statusList,
} from "./ui";
import { Upload } from "../ui/Upload";
import { Location, TextFields } from "./Create";

export function Reports({ arg, go, version, rooms }) {
  const [filters, set] = useState({ status: arg || "" }),
    [page, pageTo] = useState(1);
  const { data, error } = useResource(
    "laporan?" + query({ ...filters, page }),
    version,
  );
  function change(k, v) {
    const f = { ...filters, [k]: v };
    if (k === "tanggal") delete f.bulan;
    if (k === "bulan") delete f.tanggal;
    set(f);
    pageTo(1);
  }
  return (
    <>
      <h2>Laporan Saya</h2>
      <div className="row">
        {["", ...statusList].map((s) => (
          <button
            key={s}
            aria-pressed={filters.status === s}
            onClick={() => change("status", s)}
          >
            {s ? cap(s) : "Semua"}
          </button>
        ))}
      </div>
      <div className="fields">
        {["tanggal", "bulan"].map((k) => (
          <label key={k}>
            {cap(k)}
            <input
              type={k === "tanggal" ? "date" : "month"}
              value={filters[k] || ""}
              onChange={(e) => change(k, e.target.value)}
            />
          </label>
        ))}
        <Select
          optional
          label="Lokasi"
          items={rooms}
          value={filters.lokasi_id}
          onChange={(v) => change("lokasi_id", v)}
        />
        <button
          onClick={() => {
            set({ status: "" });
            pageTo(1);
          }}
        >
          Hapus filter
        </button>
      </div>
      {!data ? (
        <Loading error={error} />
      ) : (
        <>
          <div className="cards">
            {data.map((r) => (
              <article className="k lift stack" key={r.id}>
                <div className="row between">
                  {number(r)}
                  <Status value={r.status} handling={r.penanganan} />
                </div>
                <h3>{r.judul}</h3>
                {r.lokasi}
                <span>
                  {date(r.dibuat)} • {r.dukungan} dukungan
                </span>
                <DelayInfo delay={r.penundaan} />
                <Progress status={r.status} />
                <button onClick={() => go("Detail", r.id)}>Lihat detail</button>
              </article>
            ))}
          </div>
          {!data.length && (
            <div className="k center">
              <Empty />
              <h2>Belum ada laporan di sini</h2>
              <p>Kalau menemukan yang rusak, kasih tahu lonceng.</p>
              <button className="gold" onClick={() => go("Buat")}>
                Buat laporan
              </button>
            </div>
          )}
          <Pager rows={data} page={page} set={pageTo} />
        </>
      )}
    </>
  );
}

function Photos({ urls }) {
  return (
    urls?.length > 0 && (
      <div className="row">
        {urls.map((url, i) => (
          <a key={url} href={url} target="_blank" rel="noreferrer">
            <Image
              unoptimized
              src={url}
              width={180}
              height={128}
              alt={"Foto laporan " + (i + 1)}
            />
          </a>
        ))}
      </div>
    )
  );
}
function Finish({ r, run, tell }) {
  const [slide, move] = useState(50),
    [rating, rate] = useState(0),
    [beres, set] = useState(null);
  const done = r.histori.findLast((h) => h.status === "selesai");
  if (!done) return null;
  function submit(e) {
    e.preventDefault();
    if (!rating || beres === null)
      return tell("Pilih rating dan konfirmasi kondisi perbaikan.");
    const komentar = new FormData(e.currentTarget).get("komentar");
    run(
      () =>
        api("laporan/" + r.id + "/ulasan", "POST", {
          rating,
          beres,
          komentar,
          penyelesaian_id: done.id,
        }),
      () =>
        tell(
          beres
            ? "Terima kasih atas ulasanmu!"
            : "Admin akan memeriksa ulang laporanmu.",
        ),
    );
  }
  return (
    <>
      <section className="k">
        <h2>Sebelum dan sesudah</h2>
        {r.foto.length > 0 && r.sesudah.length > 0 ? (
          <>
            <div className="compare">
              <Image unoptimized src={r.sesudah[0]} fill alt="Sesudah" />
              <Image
                unoptimized
                src={r.foto[0]}
                fill
                style={{ clipPath: "inset(0 " + (100 - slide) + "% 0 0)" }}
                alt="Sebelum"
              />
              <span style={{ left: slide + "%" }} />
              <b>Sebelum</b>
              <b>Sesudah</b>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={slide}
              onChange={(e) => move(e.target.value)}
              aria-label="Geser untuk membandingkan foto"
            />
          </>
        ) : (
          <p>Foto pembanding belum lengkap.</p>
        )}
        <Photos urls={r.sesudah} />
        <p>
          Selesai {date(done.dibuat, true)}. Pesan admin: {done.pesan}
        </p>
      </section>
      {done.rating ? (
        <div className="k">
          <h3>Ulasanmu sudah terkirim. Terima kasih!</h3>
          {done.rating}/5 · {done.komentar}
        </div>
      ) : (
        <form className="k stack" onSubmit={submit}>
          <h2>Bagaimana hasil perbaikannya?</h2>
          <div className="row stars">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={n + " bintang"}
                aria-pressed={rating === n}
                className={n <= rating ? "lit" : ""}
                onClick={() => rate(n)}
              >
                ★
              </button>
            ))}
          </div>
          <div className="row">
            {[true, false].map((x) => (
              <button
                type="button"
                key={String(x)}
                aria-pressed={beres === x}
                onClick={() => set(x)}
              >
                {x ? "Ya, sudah beres" : "Belum, masih bermasalah"}
              </button>
            ))}
          </div>
          <label>
            Ceritakan hasil perbaikannya
            <textarea required rows={3} name="komentar" maxLength={1000} />
          </label>
          <button className="gold">Kirim ulasan</button>
        </form>
      )}
    </>
  );
}
export function Detail(props) {
  const { arg, version, go, tell, run } = props;
  const path = "laporan/" + arg;
  const { data: r, error } = useResource(path, version);
  const [edit, set] = useState(null),
    [files, upload] = useState([]);
  const back = (
    <button className="back" onClick={() => go("Laporan Saya")}>
      Kembali
    </button>
  );
  if (!r)
    return (
      <>
        {back}
        <Loading error={error} />
      </>
    );
  function evidence() {
    const form = new FormData();
    files.forEach((f) => form.append("foto", f));
    run(
      () => api(path + "/bukti", "POST", form),
      () => {
        upload([]);
        tell("Bukti tambahan terkirim.");
      },
    );
  }
  const fixed = facilityTitle(props.rooms, edit?.lokasi_id);
  function save(e) {
    e.preventDefault();
    const { deskripsi, lokasi_id } = edit;
    const judul = fixed || edit.judul;
    const kategori_id =
      deskripsi.trim() === r.deskripsi && lokasi_id === r.lokasi_id
        ? r.kategori_id
        : categoryFor(deskripsi, props.categories, fixed)?.id;
    if (!kategori_id)
      return tell("Kategori belum tersedia. Hubungi admin sekolah.");
    run(
      () => api(path, "PUT", { judul, deskripsi, kategori_id, lokasi_id }),
      () => {
        set(null);
        tell("Laporan diperbarui.");
      },
    );
  }
  return (
    <>
      {back}
      <section className="k stack">
        <div className="row">
          <Status value={r.status} handling={r.penanganan} />
          {number(r)} • Prioritas {cap(r.prioritas)} • {r.dukungan} dukungan
        </div>
        <h2>{r.judul}</h2>
        <p>{r.deskripsi}</p>
        {r.lokasi} • {date(r.dibuat, true)}
        <DelayInfo delay={r.penundaan} />
        <Progress status={r.status} />
        <Photos urls={r.foto} />
      </section>
      {r.status === "ditolak" && (
        <section className="k warning">
          <h3>Alasan penolakan</h3>
          {r.histori.findLast((h) => h.status === "ditolak")?.pesan}
        </section>
      )}
      {r.status === "menunggu" && (
        <>
          <button
            onClick={() =>
              set(
                edit
                  ? null
                  : { ...props.rooms.find((o) => o.id === r.lokasi_id), ...r },
              )
            }
          >
            {edit ? "Batal" : "Edit laporan"}
          </button>
          {edit && (
            <form className="k stack" onSubmit={save}>
              <TextFields fixed={fixed} values={edit} set={set} />
              <Location
                {...props}
                values={edit}
                set={(next) =>
                  set({
                    ...next,
                    judul: fixed ? suggestTitle(next.deskripsi) : next.judul,
                  })
                }
              />
              Foto awal belum bisa diganti. Perubahan lokasi atau kategori
              otomatis akan menghapus dukungan.
              <button className="gold">Simpan perubahan</button>
            </form>
          )}
        </>
      )}
      {r.minta_bukti && (
        <section className="k stack warning">
          <h3>Admin membutuhkan bukti tambahan</h3>
          {
            r.histori.findLast(
              (h) =>
                h.role === "admin" && h.pesan?.startsWith("Permintaan bukti:"),
            )?.pesan
          }
          <Upload files={files} set={upload} tell={tell} required />
          <button className="gold" disabled={!files.length} onClick={evidence}>
            Kirim bukti tambahan
          </button>
        </section>
      )}
      {r.status === "selesai" && <Finish r={r} run={run} tell={tell} />}
      <section className="k">
        <h2>Timeline aktivitas</h2>
        {r.histori
          .slice()
          .reverse()
          .map((h) => (
            <div className="event" key={h.id}>
              <strong>
                {date(h.dibuat, true)} · {cap(h.role)}{" "}
                {h.status && "• " + cap(h.status)}
              </strong>
              <p>{h.pesan}</p>
              {h.rating && (
                <p>
                  {h.rating}/5 · {h.komentar}
                </p>
              )}
              <Photos urls={h.foto} />
            </div>
          ))}
      </section>
    </>
  );
}
