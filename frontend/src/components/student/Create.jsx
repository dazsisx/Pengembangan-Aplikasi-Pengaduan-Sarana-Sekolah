import { suggestTitle } from "./title.mjs";
import Denah from "../denah/Denah";
import { useState, useEffect } from "react";
import Image from "next/image";
import { api, useResource, Loading, Select, Status, number } from "./ui";
import { Success } from "./Artwork";

function Preview({ file, remove }) {
  const [url, set] = useState("");
  useEffect(() => {
    const reader = new FileReader();
    reader.onload = () => set(reader.result);
    reader.readAsDataURL(file);
    return () => reader.abort();
  }, [file]);
  return (
    <div>
      {url && (
        <Image unoptimized src={url} width={110} height={90} alt={file.name} />
      )}
      <button type="button" onClick={remove}>
        Hapus
      </button>
    </div>
  );
}
export function Upload({ files, set, tell, required = false }) {
  function add(list) {
    const all = files.concat([...list]);
    if (
      all.length > 3 ||
      all.some(
        (f) =>
          !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
          f.size > 5242880,
      )
    )
      return tell("Maksimal 3 foto JPG, PNG atau WebP, masing-masing 5 MiB.");
    tell("");
    set(all);
  }
  return (
    <>
      <label
        className="drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          add(e.dataTransfer.files);
        }}
      >
        Seret foto ke sini atau pilih file
        <br />
        <small>
          {required ? "Wajib" : "Opsional"}, maksimal 3 foto JPG, PNG, atau
          WebP, 5 MiB per foto
        </small>
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            add(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      <div className="row previews">
        {files.map((file, i) => (
          <Preview
            file={file}
            key={i + file.name}
            remove={() => set(files.filter((_, j) => i !== j))}
          />
        ))}
      </div>
    </>
  );
}
export function Location({ rooms, values: v, set }) {
  function choices(key, display, list) {
    return Array.from(
      new Map(
        list
          .filter((r) => r[key])
          .map((r) => [r[key], { id: r[key], nama: r[display] }]),
      ).values(),
    );
  }
  const own = rooms.find((r) => r.kelas_saya);
  const building = rooms.filter(
    (r) => !v.gedung_id || String(r.gedung_id) === String(v.gedung_id),
  );
  const floors = building.filter(
    (r) => !v.lantai_id || String(r.lantai_id) === String(v.lantai_id),
  );
  function choose(r) {
    set({
      ...v,
      gedung_id: r?.gedung_id,
      lantai_id: r?.lantai_id,
      lokasi_id: r?.id,
    });
  }
  return (
    <>
      {own && (
        <button type="button" onClick={() => choose(own)}>
          Kelasku: {own.nama}
        </button>
      )}
      <div className="fields">
        <Select
          label="Gedung"
          optional
          items={choices("gedung_id", "gedung", rooms)}
          value={v.gedung_id}
          onChange={(gedung_id) =>
            set({ ...v, gedung_id, lantai_id: "", lokasi_id: "" })
          }
        />
        <Select
          label="Lantai"
          optional
          items={choices("lantai_id", "lantai", building)}
          value={v.lantai_id}
          onChange={(lantai_id) => set({ ...v, lantai_id, lokasi_id: "" })}
        />
        <Select
          label="Ruangan"
          items={floors.map((r) => ({
            ...r,
            nama: [r.nama, r.gedung, r.lantai].filter(Boolean).join(" · "),
          }))}
          value={v.lokasi_id}
          onChange={(id) => choose(rooms.find((r) => String(r.id) === id))}
        />
      </div>
    </>
  );
}
function Title({ values: v, set }) {
  return (
    <label>
      Judul laporan
      <input
        required
        maxLength={120}
        value={v.judul}
        onChange={(e) => set({ ...v, judul: e.target.value })}
      />
    </label>
  );
}
function Description({ values: v, set }) {
  return (
    <label>
      Deskripsi kerusakan
      <textarea
        required
        placeholder="Contoh: AC di dekat papan tulis menyala, tetapi tidak dingin sejak pagi."
        rows={5}
        maxLength={3000}
        value={v.deskripsi}
        onChange={(e) => set({ ...v, deskripsi: e.target.value })}
      />
      <small>{v.deskripsi.length}/3000</small>
    </label>
  );
}
export function TextFields(props) {
  return (
    <>
      <Title {...props} />
      <Description {...props} />
    </>
  );
}
function Similar({ values: v, version, run, next, back }) {
  const { data, error } = useResource(
    "laporan/serupa?lokasi_id=" + v.lokasi_id + "&kategori_id=" + v.kategori_id,
    version,
  );
  return (
    <div className="k stack">
      {!data ? (
        <Loading error={error} />
      ) : data.length ? (
        <>
          <h2>Ada laporan serupa di lokasi ini</h2>
          {data.map((r) => (
            <div className="line" key={r.id}>
              <div>
                <strong>{number(r)}</strong>
                <p>{r.lokasi}</p>
                <Status value={r.status} /> {r.dukungan} siswa mendukung
              </div>
              <button
                onClick={() =>
                  run(() =>
                    api(
                      "laporan/" + r.id + "/dukungan",
                      r.didukung ? "DELETE" : "POST",
                    ),
                  )
                }
              >
                {r.didukung ? "Batalkan dukungan" : "Dukung laporan"}
              </button>
            </div>
          ))}
          <p>
            Identitas pelapor, judul, deskripsi, dan foto disembunyikan demi
            privasi.
          </p>
        </>
      ) : (
        <>
          <h2>Tidak ada laporan serupa</h2>Kamu bisa melanjutkan laporan di
          lokasi ini.
        </>
      )}
      <div className="row between">
        <button onClick={back}>Kembali</button>
        <button className="gold" onClick={next}>
          {data?.length ? "Tetap buat laporan" : "Isi detail"}
        </button>
      </div>
    </div>
  );
}
export default function Create(props) {
  const [step, move] = useState(1),
    [values, set] = useState({
      deskripsi: "",
      gedung_id: props.arg?.gedung_id,
      lantai_id: props.arg?.lantai_id,
      lokasi_id: props.arg?.id,
    }),
    [files, upload] = useState([]),
    [result, finish] = useState(null);
  const { go, run, tell } = props;
  const [customTitle, editTitle] = useState(null);
  const title = customTitle ?? suggestTitle(values.deskripsi);
  const titleField = (
    <>
      <Title values={{ judul: title }} set={({ judul }) => editTitle(judul)} />
      {customTitle === null ? (
        <small>Judul otomatis dari deskripsi. Kamu bisa mengubahnya.</small>
      ) : (
        <button type="button" onClick={() => editTitle(null)}>
          Gunakan judul otomatis
        </button>
      )}
    </>
  );
  const photoField = (
    <>
      <strong>Foto kerusakan</strong>
      <Upload files={files} set={upload} tell={tell} />
    </>
  );
  const [mapCode, focusMap] = useState(props.arg?.kode_objek || "");
  function selectLocation(r, key) {
    focusMap(key);
    set((v) => ({
      ...v,
      gedung_id: r?.gedung_id || "",
      lantai_id: r?.lantai_id || "",
      lokasi_id: r?.id || "",
    }));
  }
  function updateFields(next) {
    if (next.lokasi_id !== values.lokasi_id)
      focusMap(
        props.rooms.find((r) => String(r.id) === String(next.lokasi_id))
          ?.kode_objek || "",
      );
    set(next);
  }
  function submit(e) {
    e.preventDefault();
    const form = new FormData();
    if (!title.trim()) return tell("Isi judul laporan.");
    form.set("judul", title.trim());
    for (const key of ["deskripsi", "lokasi_id", "kategori_id"])
      form.set(key, values[key]);
    files.forEach((f) => form.append("foto", f));
    run(() => api("laporan", "POST", form), finish);
  }
  if (result)
    return (
      <section className="k center narrow">
        <Success />
        <h2>Laporan berhasil dikirim!</h2>
        <strong>Nomor laporan {number(result)}</strong>
        <p>Laporanmu sedang menunggu verifikasi dari pihak sekolah.</p>
        <div className="row">
          <button className="gold" onClick={() => go("Detail", result.id)}>
            Pantau laporan
          </button>
          <button onClick={() => go("Beranda")}>Kembali ke beranda</button>
        </div>
      </section>
    );
  return (
    <div className={step === 1 ? "stack" : "stack narrow"}>
      <div className="steps">
        {["1. Lokasi", "2. Cek serupa", "3. Detail"].map((s, i) => (
          <strong key={s} className={step > i ? "on" : ""}>
            {s}
          </strong>
        ))}
      </div>
      {step === 1 && (
        <>
          <h2>Pilih lokasi kerusakan</h2>
          <p>
            Klik ruangan atau fasilitas di denah, atau pilih lokasi lewat
            formulir di bawah.
          </p>
          <Denah
            locations={props.rooms}
            selected={mapCode}
            onSelect={selectLocation}
          />
        </>
      )}
      {step === 1 ? (
        <form
          id="lokasi-laporan"
          className="k stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (!values.deskripsi.trim())
              return tell("Isi deskripsi kerusakan terlebih dahulu.");
            // Existing reports and the similarity API require a category ID.
            const fallback = props.categories.find(
              (c) => c.nama.trim().toLowerCase() === "lainnya",
            );
            if (!fallback)
              return tell(
                "Kategori internal Lainnya belum tersedia. Hubungi admin sekolah.",
              );
            set({
              ...values,
              kategori_id: fallback.id,
              deskripsi: values.deskripsi.trim(),
            });
            move(2);
          }}
        >
          <h2>Lokasi dan deskripsi kerusakan</h2>
          <Location {...props} values={values} set={updateFields} />
          <Description values={values} set={set} />
          {titleField}
          {photoField}
          <button className="gold">Lanjut</button>
        </form>
      ) : step === 2 ? (
        <Similar
          {...props}
          values={values}
          next={() => move(3)}
          back={() => move(1)}
        />
      ) : (
        <form className="k stack" onSubmit={submit}>
          <h2>Periksa laporan</h2>
          {titleField}
          <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            <strong>Deskripsi kerusakan</strong>
            <br />
            {values.deskripsi}
          </p>
          {photoField}
          <div className="row between">
            <button type="button" onClick={() => move(2)}>
              Kembali
            </button>
            <button className="gold">Kirim laporan</button>
          </div>
        </form>
      )}
    </div>
  );
}
