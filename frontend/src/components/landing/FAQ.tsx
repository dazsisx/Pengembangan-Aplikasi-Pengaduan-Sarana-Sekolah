import { Plus } from "lucide-react";
const questions = [
  [
    "Apa saja yang bisa dilaporkan?",
    "Laporkan kerusakan bangunan, furnitur, elektronik, sanitasi, atau fasilitas lainnya. Kalau ada bahaya langsung, jauhi lokasi dan segera beri tahu guru atau petugas.",
  ],
  [
    "Apakah foto wajib?",
    "Tidak. Lokasi dan uraian kerusakan perlu diisi. Foto bisa membantu petugas memahami kondisinya.",
  ],
  [
    "Apa fungsi kode QR?",
    "Kode QR membuka FaciLink versi mobile. Pilih lokasi saat membuat laporan.",
  ],
  [
    "Siapa yang menangani laporan?",
    "Admin sekolah memeriksa laporan dan memperbarui statusnya. Petugas sarpras menangani perbaikan. Kepala sekolah bisa meminta rekap dari admin.",
  ],
  [
    "Apakah papan ini menampilkan laporan sekolah?",
    "Semua laporan di halaman ini adalah contoh. Untuk melihat perkembangan laporanmu, buka riwayat laporan di aplikasi.",
  ],
];
export function FAQ() {
  return (
    <section className="wrap pad faq">
      <h2>Tanya jawab</h2>
      <div>
        {questions.map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <Plus />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
