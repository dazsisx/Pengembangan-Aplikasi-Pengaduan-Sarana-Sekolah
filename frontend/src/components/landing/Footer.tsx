import { Brand } from "@/components/ui/Brand";
import { Popup } from "@/components/ui/Popup";
import { ArrowUp } from "lucide-react";
export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="columns">
          <div>
            <a href="#beranda">
              <Brand />
            </a>
            <p>Bersama menciptakan lingkungan belajar yang lebih nyaman.</p>
          </div>
          <div>
            <h3>Navigasi</h3>
            <a href="#beranda">Beranda</a>
            <a href="#cara-kerja">Cara kerja</a>
            <a href="#unduh">Unduh aplikasi</a>
          </div>
          <div>
            <h3>Bantuan</h3>
            <a href="#faq">FAQ</a>
            <Popup label="Hubungi kami">
              <p>
                Untuk bantuan akun atau laporan, hubungi bagian sarana dan
                prasarana sekolah atau kampusmu. Sertakan nomor laporan jika
                ada. Jangan bagikan kata sandi.
              </p>
            </Popup>
            <Popup label="Kebijakan privasi">
              <p>
                Facilink menggunakan data akun, lokasi fasilitas, deskripsi, dan
                foto untuk menindaklanjuti pengaduan. Petugas dan pelapor dapat
                melihat detail laporan. Siswa lain dapat melihat ringkasan
                laporan serupa tanpa nama pelapor atau foto.
              </p>
              <p>
                Hindari menyertakan identitas pribadi dalam foto. Untuk
                permintaan terkait data, hubungi pengelola di institusimu.
              </p>
            </Popup>
          </div>
        </div>
        <div className="bottom">
          © 2026 Facilink. Hak cipta dilindungi.
          <a href="#beranda" aria-label="Kembali ke atas">
            <ArrowUp />
          </a>
        </div>
      </div>
    </footer>
  );
}
