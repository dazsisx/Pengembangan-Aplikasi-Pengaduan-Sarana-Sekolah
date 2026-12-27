import { Brand } from "../ui/Brand";
import { school } from "./examples";
export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <Brand />
        <div>
          <b>{school}</b>
          <p>[Alamat sekolah]</p>
        </div>
        <div>
          <b>Kontak sarpras</b>
          <p>[Kontak resmi sarpras]</p>
        </div>
      </div>
    </footer>
  );
}
