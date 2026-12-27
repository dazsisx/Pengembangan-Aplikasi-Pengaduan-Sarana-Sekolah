export const icon = {
  Dashboard: [
    "M4 4h7v9H4z",
    "M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z",
  ],
  Laporan: ["M6 3h9l4 4v14H6z", "M6 3h9l4 4v14H6zM9 11h7M9 15h5"],
  Penugasan: [
    "M14 6a4 4 0 0 0 5 5l-9 9-4-4z",
    "M14 6a4 4 0 0 1 6-1l-3 3 2 2 1-1a4 4 0 0 1-5 3l-8 8-3-3 8-8a4 4 0 0 1 2-3z",
  ],
  "Denah Sekolah": [
    "M3 6l6-2v14l-6 2z",
    "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14",
  ],
  Ulasan: [
    "M12 3l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z",
    "M12 3l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z",
  ],
  "Data Siswa": [
    "M2 9l10-5 10 5-10 5z",
    "M2 9l10-5 10 5-10 5zM6 11v6c3 3 9 3 12 0v-6",
  ],
  "Data Petugas": [
    "M5 10a7 7 0 0 1 14 0z",
    "M5 10a7 7 0 0 1 14 0M3 10h18M8 13a4 4 0 0 0 8 0M5 21c1-4 13-4 14 0",
  ],
  Kategori: ["M4 4h7l9 9-7 7-9-9z", "M4 4h7l9 9-7 7-9-9zM8 8h.5"],
  "Gedung & Ruangan": [
    "M5 8l7-5 7 5v13H5z",
    "M5 8l7-5 7 5v13H5zM10 21v-5h4v5M9 11h.5M14.5 11h.5",
  ],
  "Rekap Laporan": [
    "M10 9h4v11h-4z",
    "M3 20h18M5 20v-7h4v7M10 20V9h4v11M15 20V4h4v16",
  ],
  "Riwayat Aktivitas": [
    "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",
    "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l4 2",
  ],
  Pengaturan: [
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2",
  ],
};
export const groups = [
  [
    "MENU UTAMA",
    ["Dashboard", "Laporan", "Penugasan", "Denah Sekolah", "Ulasan"],
  ],
  [
    "MANAJEMEN DATA",
    ["Data Siswa", "Data Petugas", "Kategori", "Gedung & Ruangan"],
  ],
  ["LAPORAN & ANALISIS", ["Rekap Laporan", "Riwayat Aktivitas"]],
  ["SISTEM", ["Pengaturan"]],
];
export function Mascot() {
  return (
    <svg
      width="76"
      height="76"
      viewBox="0 0 80 80"
      role="img"
      aria-label="Si Lonceng, maskot FaciLink"
      className="Mascot"
    >
      <path
        d="M40 8C24 8 20 22 20 38c0 14-8 17-8 22h56c0-5-8-8-8-22C60 22 56 8 40 8z"
        fill="#FFFFFF"
        stroke="#14284B"
        strokeWidth="4"
        strokeLinejoin="round"
      ></path>
      <circle cx="31" cy="36" r="4" fill="#14284B"></circle>
      <circle cx="49" cy="36" r="4" fill="#14284B"></circle>
      <path
        d="M32 46q8 8 16 0"
        fill="none"
        stroke="#14284B"
        strokeWidth="4"
        strokeLinecap="round"
      ></path>
      <circle cx="24" cy="45" r="4" fill="#F28B82"></circle>
      <circle cx="56" cy="45" r="4" fill="#F28B82"></circle>
      <circle cx="40" cy="70" r="7" fill="#14284B"></circle>
    </svg>
  );
}
export function Bell() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="Bell"
    >
      <path
        d="M12 3c-4 0-5 3-5 7 0 4-2 5-2 6h14c0-1-2-2-2-6 0-4-1-7-5-7z"
        fill="#F5B80C"
        stroke="#14284B"
        strokeWidth="1.6"
      ></path>
      <circle cx="12" cy="19.5" r="2" fill="#14284B"></circle>
    </svg>
  );
}
