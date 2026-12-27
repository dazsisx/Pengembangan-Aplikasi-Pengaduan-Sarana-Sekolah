import Image from "next/image";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  FileText,
  Pencil,
  ClipboardList,
  Search,
  Wrench,
  CircleCheck,
  Plus,
  Menu,
  Fan,
  Droplets,
  Signal,
  BatteryFull,
  Wifi,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Navigation, Popup } from "./navigation";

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
const categories = [
  "Elektronik",
  "Furnitur",
  "Bangunan",
  "Sanitasi",
  "Olahraga",
];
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
function Brand() {
  return (
    <span className="brand">
      <svg viewBox="0 0 52 32" aria-hidden="true">
        <path
          d="M3 16 26 3 49 16M3 29 26 16 49 29"
          fill="none"
          stroke="currentColor"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      Facilink
    </span>
  );
}
function Phone() {
  return (
    <div className="phone" aria-hidden="true">
      <div className="status">
        10.24
        <span />
        <Signal />
        <Wifi />
        <BatteryFull />
      </div>
      <div className="appbar">
        <Brand />
        <Menu />
      </div>
      <strong>Halo, Raka!</strong>
      Bantu jaga fasilitas sekolah
      <br />
      kita tetap nyaman.
      <Image src="/sekolah.webp" alt="" width={250} height={161} unoptimized />
      <div className="fakeButton">
        Buat laporan <Plus />
      </div>
      <b>Laporan saya</b>
      <div className="item">
        <Fan />
        <div>
          Kipas kelas rusak<small>Diproses</small>
        </div>
      </div>
      <div className="item">
        <Droplets />
        <div>
          Keran bocor<small>Menunggu verifikasi</small>
        </div>
      </div>
    </div>
  );
}
function Download() {
  const link = process.env.NEXT_PUBLIC_DOWNLOAD_URL;
  const code = (
    <QRCodeSVG
      value={link || "Facilink — Demo. Aplikasi belum tersedia."}
      size={144}
      marginSize={4}
      fgColor="#10263b"
    />
  );
  return (
    <section id="unduh">
      <div className="wrap download">
        <div>
          <h2>
            Satu laporan,<em>satu perubahan.</em>
          </h2>
          <p>
            Unduh Facilink untuk mulai
            <br />
            melapor dari HP.
          </p>
          <div className="qr">
            {code}
            <div>
              {link ? (
                <>
                  <b>Pindai untuk mengunduh</b>
                  <a href={link}>
                    Unduh aplikasi <ArrowDown />
                  </a>
                </>
              ) : (
                <>
                  <b>QR Demo</b>Tautan belum tersedia
                </>
              )}
            </div>
          </div>
        </div>
        <Phone />
      </div>
    </section>
  );
}
export default function Home() {
  return (
    <>
      <Navigation>
        <a href="#beranda" aria-label="Facilink, beranda">
          <Brand />
        </a>
      </Navigation>
      <main>
        <section id="beranda">
          <div className="wrap hero">
            <div className="intro">
              <div className="eyebrow">Layanan pengaduan fasilitas</div>
              <h1>
                Fasilitas rusak?<em>Yuk, laporkan.</em>
              </h1>
              <p>
                Laporkan kerusakan fasilitas sekolah atau kampus lewat aplikasi
                Facilink dan pantau perbaikannya sampai selesai.
              </p>
              <div className="actions">
                <a className="primary" href="#unduh">
                  Unduh aplikasi <ArrowDown />
                </a>
                <a href="#cara-kerja">
                  Cara kerja <ArrowRight />
                </a>
              </div>
            </div>
            <Image
              className="school"
              src="/sekolah.webp"
              alt="Miniatur sekolah dengan siswa di halaman dan bendera Merah Putih"
              width={1254}
              height={806}
              preload
              unoptimized
            />
          </div>
        </section>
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
        <section id="kategori">
          <div className="wrap block">
            <h2>Apa yang bisa dilaporkan?</h2>
            <ul className="categories">
              {categories.map((name) => (
                <li key={name}>
                  <Image
                    src={"/" + name.toLowerCase() + ".webp"}
                    width={250}
                    height={354}
                    alt=""
                    unoptimized
                  />
                  {name}
                </li>
              ))}
            </ul>
          </div>
        </section>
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
        <Download />
      </main>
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
                  Facilink menggunakan data akun, lokasi fasilitas, deskripsi,
                  dan foto untuk menindaklanjuti pengaduan. Petugas dan pelapor
                  dapat melihat detail laporan. Siswa lain dapat melihat
                  ringkasan laporan serupa tanpa nama pelapor atau foto.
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
    </>
  );
}
