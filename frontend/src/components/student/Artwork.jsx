export const levels = [
  ["Observer", 0, "", "M0 0", "#FFFFFF"],
  ["Contributor", 50, "", "M10 52h16v24H10zM13 52q5-10 10 0", "#2F64D6"],
  ["Guardian", 150, "", "M27 28a23 20 0 0 1 46 0zM22 28h56v6H22z", "#F5B80C"],
  ["Changemaker", 300, "M32 40L8 90h84L68 40z", "M0 0", "#FFFFFF"],
  ["Sarana Hero", 500, "", "M30 24V6l11 10 9-14 9 14 11-10v18z", "#F5B80C"],
];
export const badges = [
  ["First Step", "1 laporan diverifikasi", "M5 21V4h12l-2 4 2 4H5"],
  [
    "School Guardian",
    "10 laporan diverifikasi",
    "M12 3l8 3v6c0 5-3 8-8 9-5-1-8-4-8-9V6z",
  ],
  [
    "Sharp Eye",
    "1 kali mengirim bukti tambahan",
    "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  ],
  [
    "Good Reviewer",
    "Memberikan 5 ulasan",
    "M12 3l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z",
  ],
  [
    "Changemaker",
    "5 konfirmasi perbaikan berhasil",
    "M13 2L4 14h7l-1 8 9-12h-7z",
  ],
];
export function Hello() {
  return (
    <svg
      width="130"
      height="130"
      viewBox="0 0 100 100"
      role="img"
      aria-label="Maskot lonceng melambai"
      className="hop"
    >
      <path
        d="M50 12C32 12 27 28 27 46c0 17-10 20-10 27h66c0-7-10-10-10-27 0-18-5-34-23-34z"
        fill="#FFFFFF"
        stroke="#14284B"
        strokeWidth="4"
        strokeLinejoin="round"
      ></path>
      <path
        d="M34 44q5-7 10 0M57 44q5-7 10 0"
        fill="none"
        stroke="#14284B"
        strokeWidth="4"
        strokeLinecap="round"
      ></path>
      <path d="M41 54q9 14 18 0z" fill="#14284B"></path>
      <circle cx="32" cy="56" r="5" fill="#F28B82"></circle>
      <circle cx="68" cy="56" r="5" fill="#F28B82"></circle>
      <circle cx="50" cy="84" r="8" fill="#14284B"></circle>
      <path
        d="M80 50q14-6 12-24"
        fill="none"
        stroke="#14284B"
        strokeWidth="5"
        strokeLinecap="round"
      ></path>
      <circle
        cx="92"
        cy="24"
        r="6"
        fill="#FFFFFF"
        stroke="#14284B"
        strokeWidth="3"
      ></circle>
    </svg>
  );
}
export function Success() {
  return (
    <svg
      width="120"
      height="120"
      viewBox="0 0 100 100"
      aria-hidden="true"
      className="hop"
    >
      <path
        d="M50 12C32 12 27 28 27 46c0 17-10 20-10 27h66c0-7-10-10-10-27 0-18-5-34-23-34z"
        fill="#F5B80C"
        stroke="#14284B"
        strokeWidth="4"
      ></path>
      <path
        d="M34 44q5-7 10 0M57 44q5-7 10 0M40 54q10 12 20 0"
        fill="none"
        stroke="#14284B"
        strokeWidth="4"
        strokeLinecap="round"
      ></path>
      <circle cx="50" cy="84" r="8" fill="#14284B"></circle>
      <path
        d="M10 20l8 8M90 20l-8 8M50 0v6M4 48h9M96 48h-9"
        stroke="#D12F22"
        strokeWidth="4"
        strokeLinecap="round"
      ></path>
    </svg>
  );
}
export function Empty() {
  return (
    <svg width="110" height="110" viewBox="0 0 100 100" aria-hidden="true">
      <path
        d="M50 12C32 12 27 28 27 46c0 17-10 20-10 27h66c0-7-10-10-10-27 0-18-5-34-23-34z"
        fill="#DCE6FA"
        stroke="#14284B"
        strokeWidth="4"
      ></path>
      <path
        d="M35 46h10M57 46h10M42 60q8-5 16 0"
        stroke="#14284B"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      ></path>
      <circle cx="50" cy="84" r="8" fill="#14284B"></circle>
    </svg>
  );
}
export function Level({ jubah, aksesori, warna }) {
  return (
    <svg width="90" height="90" viewBox="0 0 100 100" aria-hidden="true">
      <path d={jubah} fill="#D12F22" stroke="#14284B" strokeWidth="3"></path>
      <path
        d="M50 18C34 18 29 32 29 48c0 16-9 19-9 26h60c0-7-9-10-9-26 0-16-5-30-21-30z"
        fill="#FFFFFF"
        stroke="#14284B"
        strokeWidth="4"
      ></path>
      <circle cx="41" cy="46" r="4" fill="#14284B"></circle>
      <circle cx="59" cy="46" r="4" fill="#14284B"></circle>
      <path
        d="M42 56q8 8 16 0"
        fill="none"
        stroke="#14284B"
        strokeWidth="4"
        strokeLinecap="round"
      ></path>
      <circle cx="50" cy="85" r="7" fill="#14284B"></circle>
      <path
        d={aksesori}
        fill={warna}
        stroke="#14284B"
        strokeWidth="3"
        strokeLinejoin="round"
      ></path>
    </svg>
  );
}
export function Medal({ ikon }) {
  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#14284B"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ikon}></path>
    </svg>
  );
}
