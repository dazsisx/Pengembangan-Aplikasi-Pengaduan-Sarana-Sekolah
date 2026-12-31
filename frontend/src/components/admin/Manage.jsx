import { useWibRefresh } from "../useWibRefresh";
import { readSkills, writeSkills } from "./skills.mjs";
import Reports from "./Reports";
import { activity } from "./ui";
import { useState } from "react";
import {
  Badge,
  Table,
  Pager,
  Field,
  Tabs,
  cap,
  code,
  date,
  request,
  Loading,
  query,
  useData,
  useOptions,
} from "./ui";
const names = {
  login: "NIS",
  password: "Password baru",
  password_lama: "Password lama",
  kode_objek: "Kode objek Blender",
  kontak: "Kontak",
  logo_url: "URL logo",
  mobile_url: "URL mobile",
  model_url: "URL model (.glb)",
  model_versi: "Versi model",
  lokasi_id: "Ruangan",
};
const label = (k) => names[k] || cap(k.replace("_id", ""));
const keys = {
  "Data Siswa": "siswa",
  "Data Petugas": "petugas",
  Kategori: "kategori",
  Gedung: "gedung",
  Lantai: "lantai",
  Ruangan: "lokasi",
  "Pemetaan kelas": "ruang-kelas",
  Ulasan: "ulasan",
  "Riwayat Aktivitas": "aktivitas",
};
const fields = {
  siswa: ["login", "nama", "kelas"],
  petugas: ["nama", "kontak"],
  kategori: ["nama"],
  gedung: ["nama", "kode_objek"],
  lantai: ["nama", "gedung_id", "kode_objek"],
  lokasi: ["nama", "lantai_id", "kode_objek"],
  "ruang-kelas": ["kelas", "lokasi_id"],
};
function Editor({
  title,
  cols,
  options = {},
  values = {},
  save,
  close,
  optional = false,
  skills,
}) {
  const [skillError, showError] = useState("");
  const [manual, setManual] = useState(null);
  const previous = readSkills(values.keahlian, skills);
  const other = skills?.find((c) => c.nama.toLowerCase() === "lainnya");
  const showManual = manual ?? (!!previous.custom || previous.chosen.includes(other?.nama));
  return (
    <form
      className="k"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fields = new FormData(form);
        const obj = Object.fromEntries(fields);
        if (skills) {
          const chosen = fields.getAll("keahlian");
          const custom = fields.get("customSkill")?.trim() || "";
          delete obj.customSkill;
          if (showManual && !custom && !previous.chosen.includes(other?.nama)) {
            showError("Isi keahlian lainnya.");
            form.elements.customSkill.focus();
            return;
          }
          if (showManual && !custom && other) chosen.push(other.nama);
          const value = writeSkills(chosen, custom);
          if (!value || value.length > 120) {
            showError(
              value
                ? "Pilihan keahlian melebihi 120 karakter."
                : "Pilih minimal satu keahlian.",
            );
            form.querySelector("fieldset").focus();
            return;
          }
          showError("");
          if (value === writeSkills(previous.chosen, previous.custom))
            delete obj.keahlian;
          else obj.keahlian = value;
        }
        for (const k in obj)
          if (obj[k] === "") {
            if (k.endsWith("_url") || k === "lantai_id" || k === "kode_objek")
              obj[k] = null;
            else delete obj[k];
          }
        save(obj, () => {
          form.reset();
          setManual(null);
        });
      }}
    >
      <h2>{title}</h2>
      {skills && (
        <fieldset className="skillPicker" tabIndex={-1}>
          <legend>Keahlian</legend>
          <div className="row">
            {skills.filter((c) => c !== other).map((c) => (
              <label key={c.id}>
                <input
                  type="checkbox"
                  name="keahlian"
                  value={c.nama}
                  defaultChecked={previous.chosen.includes(c.nama)}
                />
                {c.nama}
              </label>
            ))}
            <label>
              <input
                type="checkbox"
                checked={showManual}
                onChange={(e) => {
                  setManual(e.target.checked);
                  showError("");
                }}
              />
              Lainnya
            </label>
          </div>
          {showManual && (
            <label className="customSkill">
              Keahlian lainnya
              <input
                type="text"
                name="customSkill"
                defaultValue={previous.custom}
                placeholder="Contoh: Instalasi CCTV, perawatan jaringan"
                maxLength={120}
              />
            </label>
          )}
          {skillError && <p role="alert">{skillError}</p>}
          <p>Centang Lainnya untuk menulis keahlian sendiri. Total maksimal 120 karakter termasuk nama kategori.</p>
        </fieldset>
      )}
      <div className="grid">
        {cols.map((k) => (
          <Field
            key={k}
            name={k}
            label={label(k)}
            defaultValue={values[k] ?? ""}
            required={!optional && k !== "kontak" && k !== "lantai_id"}
            placeholder="Tidak dipilih"
            options={k.endsWith("_id") ? options[k.slice(0, -3)] || [] : null}
            type={
              k.startsWith("password")
                ? "password"
                : k.endsWith("_url")
                  ? "url"
                  : k === "email"
                    ? "email"
                    : "text"
            }
            autoComplete={k === "password" ? "new-password" : "off"}
          />
        ))}
        <button className="primary">Simpan</button>
        {close && (
          <button type="button" onClick={close}>
            Batal
          </button>
        )}
      </div>
    </form>
  );
}
function Settings({ arg, version, admin, rename, run, logout }) {
  const tabs = ["Profil sekolah", "Integrasi aplikasi", "Akun dan keamanan"];
  const [tab, set] = useState(arg || tabs[0]);
  const { data, error } = useData("admin/pengaturan", version);
  return (
    <>
      <Tabs current={tab} names={tabs} select={set} />
      {tab === tabs[2] ? (
        <>
          <Editor
            title="Profil administrator"
            cols={["nama"]}
            values={{ nama: admin }}
            save={(v) =>
              run(
                () => request("admin/profil", "PATCH", v),
                () => rename(v.nama),
              )
            }
          />
          <Editor
            title="Ganti password"
            cols={["password_lama", "password"]}
            save={(v) =>
              run(() => request("admin/password", "PATCH", v), logout)
            }
          />
          <button
            onClick={() => run(() => request("admin/sesi", "DELETE"), logout)}
          >
            Keluar dari semua perangkat
          </button>
        </>
      ) : data ? (
        <Editor
          key={tab}
          title={tab}
          optional
          cols={
            tab === tabs[0]
              ? ["nama", "alamat", "telepon", "email", "logo_url"]
              : ["mobile_url", "model_url", "model_versi"]
          }
          values={data}
          save={(v) => run(() => request("admin/pengaturan", "PATCH", v))}
        />
      ) : (
        <Loading error={error} />
      )}
    </>
  );
}
function Student({ student, go, back }) {
  const tabs = ["Profil", "Histori Laporan", "Pencapaian"];
  const [tab, set] = useState("Gedung"),
    [page, paginate] = useState(1);
  const { data, error } = useData(
    "laporan?" + query({ nis: student.login, page }),
  );
  return (
    <>
      <button onClick={back}>Kembali ke data siswa</button>
      <Tabs current={tab} names={tabs} select={set} />
      {tab === tabs[0] ? (
        <Table
          columns={["NIS", "Nama", "Kelas", "Laporan"]}
          rows={[
            [
              student.login,
              student.nama,
              student.kelas,
              student.jumlah_laporan,
            ],
          ]}
        />
      ) : tab === tabs[2] ? (
        <div className="k">
          {student.poin} poin ·{" "}
          {student.badge.join(", ") || "Belum ada lencana"}
        </div>
      ) : data ? (
        <>
          <Table
            columns={["Laporan", "Status", "Aksi"]}
            rows={data.map((r) => [
              r.judul,
              <Badge key="status" value={r.status} />,
              <button key="open" onClick={() => go("Detail", r.id)}>
                Detail
              </button>,
            ])}
          />
          <Pager page={page} set={paginate} rows={data} />
        </>
      ) : (
        <Loading error={error} />
      )}
    </>
  );
}
function Records({ kind, version, run, go }) {
  const [page, set] = useState(1),
    [f, filter] = useState({}),
    [edit, select] = useState(null),
    [student, open] = useState(null);
  const path = "admin/" + kind;
  const { refresh } = useWibRefresh(kind === "petugas");
  const { data, error } = useData(
    path + "?" + query({ ...f, page }),
    version + "-" + refresh,
  );
  const cols = fields[kind];
  const isStudent = kind === "siswa",
    mapping = kind === "ruang-kelas";
  const opts = useOptions(
    {
      petugas: "kategori",
      lantai: "gedung",
      lokasi: "lantai",
      "ruang-kelas": "lokasi",
    }[kind] || "",
    version,
  );
  if (student)
    return <Student student={student} go={go} back={() => open(null)} />;
  if (!cols)
    return !data ? (
      <Loading error={error} />
    ) : (
      <>
        {kind === "ulasan" ? (
          <Table
            columns={[
              "Laporan",
              "Rating",
              "Komentar",
              "Hasil",
              "Waktu",
              "Aksi",
            ]}
            rows={data.map((r) => [
              code(r) + " · " + r.judul,
              r.rating + "/5",
              r.komentar,
              r.beres ? "Sudah beres" : "Periksa ulang",
              date(r.dibuat),
              <button key="detail" onClick={() => go("Detail", r.laporan_id)}>
                Detail
              </button>,
            ])}
          />
        ) : (
          <Table
            columns={["Waktu", "Admin", "Aktivitas", "Objek"]}
            rows={data.map((r) => [
              date(r.dibuat),
              r.admin,
              activity(r.aksi),
              r.objek,
            ])}
          />
        )}
        <Pager page={page} set={set} rows={data} />
      </>
    );
  const close = () => select(null);
  function save(v, reset) {
    const target = edit
      ? path + "/" + edit.id + (edit.reset ? "/password" : "")
      : kind === "petugas"
        ? path
        : kind;
    run(
      () => request(target, mapping ? "PUT" : edit ? "PATCH" : "POST", v),
      () => {
        reset();
        close();
      },
    );
  }
  function change(k, value) {
    filter({ ...f, [k]: value });
    set(1);
  }
  return (
    <>
      {isStudent && (
        <div className="k grid">
          <Field
            label="Nama atau NIS"
            value={f.cari || ""}
            onChange={(e) => change("cari", e.target.value)}
          />
          <Field
            label="Kelas"
            value={f.kelas || ""}
            onChange={(e) => change("kelas", e.target.value)}
          />
          <Field
            label="Status"
            options={[
              { id: "true", nama: "Aktif" },
              { id: "false", nama: "Nonaktif" },
            ]}
            onChange={(e) => change("aktif", e.target.value)}
          />
        </div>
      )}
      <Editor
        key={(edit?.id || "new") + String(edit?.reset) + kind + (kind === "petugas" && !!opts.kategori)}
        title={
          edit?.reset
            ? "Reset password · " + edit.nama
            : (edit ? "Edit " : "Tambah ") + kind.replace("-", " ")
        }
        values={edit || {}}
        cols={
          edit?.reset
            ? ["password"]
            : isStudent && !edit
              ? [...cols, "password"]
              : cols
        }
        options={opts}
        skills={
          kind === "petugas"
            ? (opts.kategori || []).filter((c) => c.aktif)
            : undefined
        }
        close={edit && close}
        save={save}
      />
      {opts.error && <Loading error={opts.error} />}
      {isStudent && (
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            run(
              () => request(path + "/impor", "POST", new FormData(form)),
              () => form.reset(),
            );
          }}
        >
          <a href="/template-siswa.xlsx" download>
            Unduh template
          </a>
          <input
            required
            type="file"
            aria-label="File Excel"
            accept=".xlsx"
            name="file"
          />
          <button>Impor Excel</button>
        </form>
      )}
      {data ? (
        <>
          <Table
            columns={[
              ...cols.map(label),
              ...(kind === "petugas" ? ["Tugas aktif", "Kehadiran"] : []),
              ...(mapping ? [] : ["Status"]),
              "Aksi",
            ]}
            rows={data.map((r) => {
              const active = r.aktif ?? r.tersedia;
              const actions = (
                <div key="actions" className="row">
                  {mapping ? (
                    <button
                      onClick={() =>
                        run(() =>
                          request(
                            path + "/" + encodeURIComponent(r.kelas),
                            "DELETE",
                          ),
                        )
                      }
                    >
                      Lepas
                    </button>
                  ) : (
                    <>
                      {isStudent && (
                        <>
                          <button onClick={() => open(r)}>Detail</button>
                          <button onClick={() => select({ ...r, reset: true })}>
                            Reset password
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => {
                          select(r);
                          window.scrollTo(0, 0);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() =>
                          run(() =>
                            request(path + "/" + r.id, "PATCH", {
                              aktif: !active,
                            }),
                          )
                        }
                      >
                        {active ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </>
                  )}
                </div>
              );
              return [
                ...cols.map((k) =>
                  k.endsWith("_id")
                    ? opts[k.slice(0, -3)]?.find((o) => o.id === r[k])?.nama
                    : r[k],
                ),
                ...(kind === "petugas"
                  ? [
                      r.tugas_aktif,
                      <select
                        key="attendance"
                        aria-label={"Kehadiran " + r.nama}
                        disabled={r.tanggal_hadir === undefined}
                        value={r.hadir == null ? "" : String(r.hadir)}
                        onChange={(e) => {
                          const hadir = e.target.value === "true";
                          run(() =>
                            request(path + "/" + r.id, "PATCH", { hadir }),
                          );
                        }}
                      >
                        <option value="" disabled>
                          {r.tanggal_hadir === undefined
                            ? "Perlu migrasi 010"
                            : "Belum dikonfirmasi"}
                        </option>
                        <option value="true">Hadir</option>
                        <option value="false">Absen</option>
                      </select>,
                    ]
                  : []),
                ...(mapping
                  ? []
                  : [
                      <Badge
                        key="active"
                        value={active ? "aktif" : "nonaktif"}
                      />,
                    ]),
                actions,
              ];
            })}
          />
          <Pager rows={data} page={page} set={set} />
        </>
      ) : (
        <Loading error={error} />
      )}
    </>
  );
}
export default function Manage(props) {
  const tabs = ["Denah", "Gedung", "Lantai", "Ruangan", "Pemetaan kelas"];
  const [tab, set] = useState("Gedung");
  if (props.view === "Pengaturan") return <Settings {...props} />;
  const building = props.view === "Gedung & Ruangan";
  return (
    <>
      {building && <Tabs names={tabs} current={tab} select={set} />}
      {building && tab === "Denah" ? (
        <Reports {...props} map />
      ) : (
        <Records
          key={tab}
          kind={keys[building ? tab : props.view]}
          {...props}
        />
      )}
    </>
  );
}
