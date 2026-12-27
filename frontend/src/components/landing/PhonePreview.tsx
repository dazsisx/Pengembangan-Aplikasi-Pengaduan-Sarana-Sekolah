import Image from "next/image";
import { Brand } from "@/components/ui/Brand";
import {
  Plus,
  Menu,
  Fan,
  Droplets,
  Signal,
  BatteryFull,
  Wifi,
} from "lucide-react";
export function PhonePreview() {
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
