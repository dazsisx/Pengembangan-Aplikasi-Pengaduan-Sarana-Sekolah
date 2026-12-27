import Image from "next/image";
import { ArrowDown, ArrowRight } from "lucide-react";
export function Hero() {
  return (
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
  );
}
