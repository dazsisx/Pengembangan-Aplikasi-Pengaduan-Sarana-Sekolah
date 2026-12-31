import { useState, useEffect } from "react";
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "—");
export const code = (r) => "FL-" + String(r.nomor).padStart(3, "0");
export const date = (s) =>
  s
    ? new Date(s).toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Jakarta",
      })
    : "—";
export const colors = {
  menunggu: "#E5B800",
  diverifikasi: "#2F64D6",
  diproses: "#E8761C",
  selesai: "#2E8B57",
  ditolak: "#C0362C",
};
export const priorities = ["rendah", "sedang", "tinggi", "darurat"];
export function Badge({ value }) {
  return <span className={"badge " + value}>{cap(value)}</span>;
}
export function Table({ columns, rows }) {
  return (
    <div className="k table">
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell ?? "—"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p>Belum ada data yang cocok.</p>}
    </div>
  );
}
export function Tabs({ names, current, select }) {
  return (
    <div className="row">
      {names.map((n) => (
        <button key={n} aria-pressed={current === n} onClick={() => select(n)}>
          {n}
        </button>
      ))}
    </div>
  );
}
export function Field({ label, options, ...props }) {
  return (
    <label>
      {label}
      {options ? (
        <select {...props}>
          <option value="">
            {props.required ? "Pilih…" : props.placeholder || "Semua"}
          </option>
          {options.map((o) => (
            <option key={o.id ?? o} value={o.id ?? o}>
              {o.nama ?? cap(o)}
            </option>
          ))}
        </select>
      ) : (
        <input {...props} />
      )}
    </label>
  );
}
export function query(values) {
  return new URLSearchParams(
    Object.entries(values).filter(([, v]) => v !== "" && v != null),
  ).toString();
}
export async function request(path, method = "GET", data) {
  const file = data instanceof FormData;
  const res = await fetch("/admin/api/" + path, {
    method,
    headers: {
      "X-FaciLink": "admin",
      ...(!file && data ? { "Content-Type": "application/json" } : {}),
    },
    body: file ? data : JSON.stringify(data),
    cache: "no-store",
  });
  if (res.status === 401) {
    location.reload();
    throw Error("Sesi berakhir");
  }
  const value = await res.json().catch(() => null);
  if (!res.ok) throw Error(value?.error || "Permintaan gagal.");
  return value;
}
export function useData(path, version = 0) {
  const [result, set] = useState({});
  useEffect(() => {
    if (!path) return;
    let active = true;
    request(path)
      .then((data) => {
        if (active) set({ path, data });
      })
      .catch((e) => {
        if (active) set({ path, error: e.message });
      });
    return () => {
      active = false;
    };
  }, [path, version]);
  return result.path === path ? result : {};
}
export function Loading({ error }) {
  return (
    <div className="k" role="status">
      {error || "Memuat…"}
    </div>
  );
}
export function Pager({ page, set, rows }) {
  return (
    (page > 1 || rows?.length === 30) && (
      <div className="row">
        <button disabled={page === 1} onClick={() => set(page - 1)}>
          Sebelumnya
        </button>
        Halaman {page}
        <button disabled={rows?.length !== 30} onClick={() => set(page + 1)}>
          Berikutnya
        </button>
      </div>
    )
  );
}
// Master lists back dropdowns, so load beyond the first 30 options.
export function useOptions(keys, version) {
  const [state, set] = useState({});
  useEffect(() => {
    let active = true;
    async function load(key) {
      let rows = [],
        page = 1;
      while (active) {
        const batch = await request("admin/" + key + "?page=" + page++);
        rows = rows.concat(batch);
        if (batch.length < 30) break;
      }
      return [key, rows];
    }
    Promise.all(keys.split(" ").filter(Boolean).map(load))
      .then((pairs) => {
        if (active) set(Object.fromEntries(pairs));
      })
      .catch((e) => {
        if (active) set({ error: e.message });
      });
    return () => {
      active = false;
    };
  }, [keys, version]);
  return state;
}

const activities = {
  login: "Masuk ke FaciLink",
  profile: "Mengubah profil",
  password: "Mengganti password",
  revoke: "Mencabut sesi",
  export: "Meminta ekspor rekap",
  import: "Mengimpor siswa",
  student: "Memperbarui data siswa",
  reset: "Mereset password siswa",
  kategori: "Memperbarui kategori",
  gedung: "Memperbarui gedung",
  lantai: "Memperbarui lantai",
  lokasi: "Memperbarui ruangan",
  unmap: "Melepas pemetaan kelas",
  new_staff: "Menambah petugas",
  edit_staff: "Mengubah petugas",
  assign: "Mengatur penugasan atau prioritas",
  read: "Membaca notifikasi",
  configure: "Mengubah pengaturan",
  create_user: "Menambah siswa",
  add_building: "Menambah gedung",
  add_floor: "Menambah lantai",
  add_room: "Menambah ruangan",
  add_category: "Menambah kategori",
  map_class: "Memetakan kelas",
  map_room: "Memetakan ruangan",
  transition: "Mengubah status laporan",
  completion_photos: "Menambahkan foto sesudah perbaikan",
  feedback: "Mengirim umpan balik",
  request_evidence: "Meminta bukti tambahan",
};
export function activity(action) {
  const key = action.replace("admin.", "");
  return activities[key] || cap(key.replaceAll("_", " "));
}
