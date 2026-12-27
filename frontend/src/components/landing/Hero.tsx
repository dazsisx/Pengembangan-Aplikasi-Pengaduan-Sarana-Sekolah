import Image from "next/image";
import { ArrowDown, ArrowRight, Fan, Droplets } from "lucide-react";

export function Hero() {
  return (
    <section id="beranda">
      <div className="wrap hero">
        <div className="intro">
          <h1>
            Ada yang rusak <em>di sekolahmu?</em>
          </h1>
          <p>
            Pilih lokasi, jelaskan kerusakannya, lalu kirim laporan lewat HP.
            Kamu bisa menambahkan foto dan memantau perbaikannya di Facilink.
          </p>
          <div className="actions">
            <a
              className="primary"
              href={process.env.NEXT_PUBLIC_DOWNLOAD_URL?.trim() || "#unduh"}
            >
              Unduh aplikasi <ArrowDown />
            </a>
            <a href="#cara-kerja">
              Cara kerja <ArrowRight />
            </a>
          </div>
        </div>
        <div className="campus">
          <Image
            className="school"
            src="/sekolah.webp"
            alt="Miniatur sekolah dengan siswa di halaman dan bendera Merah Putih"
            width={1254}
            height={806}
            sizes="(max-width: 760px) 100vw, (max-width: 1520px) 54vw, 820px"
            preload
          />
          <ul aria-label="Contoh laporan siswa">
            <li>
              <Fan aria-hidden />
              <div>
                Kipas kelas rusak<small>Diproses</small>
              </div>
            </li>
            <li>
              <Droplets aria-hidden />
              <div>
                Keran bocor<small>Menunggu verifikasi</small>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
