import { Popup } from "../ui/Popup";
import { school } from "./examples";

export function Footer() {
  const portal = process.env.NEXT_PUBLIC_ADMIN_URL;
  return (
    <footer>
      <div className="wrap">
        <div className="footerColumns">
          <div>
            <a className="footerBrand" href="#atas">
              FaciLink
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
            {portal ? (
              <a href={portal}>Masuk</a>
            ) : (
              <Popup label="Masuk">Portal sekolah belum tersedia.</Popup>
            )}
          </div>
          <div>
            <h3>Kontak</h3>
            <p>
              {school}
              <br />
              [Alamat Sekolah]
              <br />
              Telepon: [Nomor sarpras]
              <br />
              Email: [Email sekolah]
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
