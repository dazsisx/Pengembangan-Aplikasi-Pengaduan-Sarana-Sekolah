import { Plus } from "lucide-react";
const questions = [
  [
    "Siapa yang bisa melapor?",
    "Siswa dan mahasiswa dengan akun Facilink dari sekolah atau kampus yang terdaftar bisa mengirim laporan melalui aplikasi.",
  ],
  [
    "Bagaimana cara mendapat akun?",
    "Hubungi admin sekolah atau kampus. Siapkan NIS atau NIM agar admin bisa memeriksa data dan membuat akunmu.",
  ],
  [
    "Apakah laporan harus disertai foto?",
    "Foto awal bersifat opsional. Kamu bisa menyertakan hingga tiga foto JPEG, PNG, atau WebP, masing-masing maksimal 5 MB. Petugas juga bisa meminta bukti tambahan.",
  ],
  [
    "Di mana saya bisa melihat progres?",
    "Buka riwayat laporan di aplikasi, lalu pilih laporan yang ingin kamu pantau. Di sana kamu bisa melihat perubahan status, tanggapan petugas, dan foto hasil perbaikan.",
  ],
];

export function FAQ() {
  return (
    <section className="wrap block faq" id="faq">
      <h2>Pertanyaan umum</h2>
      <div>
        {questions.map(([question, answer]) => (
          <details key={question} name="faq">
            <summary>
              {question}
              <Plus aria-hidden="true" />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
