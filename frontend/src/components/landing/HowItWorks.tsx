import {
  FileText,
  Pencil,
  ClipboardList,
  Search,
  Wrench,
  CircleCheck,
} from "lucide-react";
const steps = [
  {
    title: "Kirim laporan",
    copy: "Tambahkan lokasi, foto, dan keterangan.",
    Icon: FileText,
    Accent: Pencil,
  },
  {
    title: "Laporan ditinjau",
    copy: "Petugas memeriksa laporanmu.",
    Icon: ClipboardList,
    Accent: Search,
  },
  {
    title: "Pantau perbaikan",
    copy: "Cek status dan tanggapan petugas.",
    Icon: Wrench,
    Accent: CircleCheck,
  },
];

export function HowItWorks() {
  return (
    <section className="wrap block" id="cara-kerja">
      <h2>Cara kerja Facilink</h2>
      <ol className="steps">
        {steps.map(({ title, copy, Icon, Accent }) => (
          <li key={title}>
            <span className="illustration" aria-hidden="true">
              <Icon />
              <Accent />
            </span>
            <div>
              <h3>{title}</h3>
              <p>{copy}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
