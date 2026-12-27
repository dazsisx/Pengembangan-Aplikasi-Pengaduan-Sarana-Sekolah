import { QRCodeSVG } from "qrcode.react";
import { ArrowDown } from "lucide-react";
import { PhonePreview } from "./PhonePreview";
export function DownloadSection() {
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
        <PhonePreview />
      </div>
    </section>
  );
}
