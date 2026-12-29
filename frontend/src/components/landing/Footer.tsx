import { SchoolLogo, Wordmark } from "../ui/Brand";
import { school } from "./examples";

export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="footerColumns">
          <div>
            <a className="footerBrand" href="#atas">
              <Wordmark />
            </a>
            <p>
              Tempat warga sekolah melaporkan sarana yang rusak dan memantau
              perbaikannya.
            </p>
          </div>
          <div className="footerMenu">
            <h3>Menu</h3>
            <a href="#cara">Cara lapor</a>
            <a href="#pantau">Pantau laporan</a>
            <a href="/login">Masuk</a>
          </div>
          <div>
            <h3 className="schoolContact">
              <SchoolLogo />
              {school}
            </h3>
            <p>
              Jl. Lentera Teknologi No. 27, RT 005/RW 008
              <br />
              Duren Sawit, Jakarta Timur 13440
              <br />
              Telepon Sarpras: (021) 0000-2727
              <br />
              Email: info@smklenterakarya.example
            </p>
          </div>
        </div>
        <p className="safety">
          <strong>Keadaan berbahaya?</strong> Kabel terbuka, plafon mau jatuh,
          atau kaca pecah: menjauh dan segera beri tahu guru terdekat, baru buat
          laporan.
        </p>
        <small>© 2026 FaciLink, {school}</small>
      </div>
    </footer>
  );
}
