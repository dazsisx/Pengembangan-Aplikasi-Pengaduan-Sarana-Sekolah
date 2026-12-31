import { useEffect, useState } from "react";
export const statusList = [
  "menunggu",
  "diverifikasi",
  "diproses",
  "selesai",
  "ditolak",
];
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const number = (r) => "FL-" + String(r.nomor).padStart(4, "0");
export const date = (s, time = false) =>
  new Date(s).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: time ? "short" : undefined,
    timeZone: "Asia/Jakarta",
  });
export const query = (values) =>
  new URLSearchParams(Object.entries(values).filter(([, v]) => v)).toString();
export async function api(path, method = "GET", data, signal) {
  const form = data instanceof FormData;
  const response = await fetch("/siswa/api/" + path, {
    method,
    signal,
    cache: "no-store",
    headers: {
      "X-FaciLink": "siswa",
      ...(data && !form ? { "Content-Type": "application/json" } : {}),
    },
    body: form ? data : JSON.stringify(data),
  });
  if (response.status === 401) {
    window.location.replace("/login");
    throw Error("Sesi berakhir.");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok)
    throw Error(result?.error || "Permintaan gagal. Coba lagi.");
  return result;
}
export function useResource(path, version = 0) {
  const [result, set] = useState({});
  useEffect(() => {
    if (!path) return;
    const ctrl = new AbortController();
    api(path, "GET", undefined, ctrl.signal)
      .then((data) => set({ path, data }))
      .catch((e) => {
        if (!ctrl.signal.aborted) set({ path, error: e.message });
      });
    return () => ctrl.abort();
  }, [path, version]);
  return result.path === path ? result : {};
}
export function Loading({ error }) {
  return <p role="status">{error || "Memuat…"}</p>;
}
export function Status({ value, handling }) {
  if (value === "diverifikasi" && ["eksternal", "tunda"].includes(handling))
    return <span className="pill diverifikasi">
      {handling === "tunda" ? "Penugasan ditunda" : "Menunggu teknisi eksternal"}
    </span>;
  return <span className={"pill " + value}>{cap(value)}</span>;
}
export function Progress({ status }) {
  const steps =
    status === "ditolak"
      ? ["Dikirim", "Ditolak"]
      : ["Dikirim", "Verifikasi", "Proses", "Selesai"];
  return (
    <div className="track">
      {steps.map((s, i) => (
        <span className={i <= statusList.indexOf(status) ? "on" : ""} key={s}>
          {s}
        </span>
      ))}
    </div>
  );
}
export function Pager({ page, set, rows }) {
  return (
    (page > 1 || rows.length === 30) && (
      <div className="row">
        <button disabled={page === 1} onClick={() => set(page - 1)}>
          Sebelumnya
        </button>
        {page}
        <button disabled={rows.length < 30} onClick={() => set(page + 1)}>
          Berikutnya
        </button>
      </div>
    )
  );
}
export function Select({ label, items, value, onChange, optional = false }) {
  return (
    <label>
      {label}
      <select
        required={!optional}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">
          {optional ? "Semua" : "Pilih " + label.toLowerCase()}
        </option>
        {items.map((r) => (
          <option key={r.id} value={r.id}>
            {r.nama}
          </option>
        ))}
      </select>
    </label>
  );
}
