"use client";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { MobileLink, mobileUrl } from "./MobileLink";
export function Phone() {
  const [sent, send] = useState(false);
  return (
    <section id="hp">
      <div className="wrap split pad">
        <div>
          <h2>{mobileUrl ? "Scan, lalu buka di HP" : "FaciLink di HP"}</h2>
          {mobileUrl && (
            <p className="scanText">
              Arahkan kamera HP ke kode QR untuk membuka FaciLink versi mobile.
            </p>
          )}
          <MobileLink />
        </div>
        <div className="demo">
          <div className="poster">
            {mobileUrl ? (
              <>
                <b>FaciLink</b>
                <div className="qr">
                  <QRCodeSVG
                    value={mobileUrl}
                    marginSize={4}
                    size={200}
                    fgColor="#14284B"
                    title="Buka FaciLink versi mobile"
                  />
                </div>
                Versi mobile
              </>
            ) : (
              <div className="comingSoon">Versi mobile segera hadir</div>
            )}
          </div>
          <form
            className="phone"
            onSubmit={(e) => {
              e.preventDefault();
              send(true);
            }}
          >
            <h3>Form contoh</h3>

            <label>
              Kerusakan
              <textarea
                required
                placeholder="Contoh: Kipas rusak"
                onChange={() => send(false)}
              />
            </label>
            <button className="btn">Coba kirim</button>
            <small role="status">
              {sent ? "Simulasi selesai. Data tidak disimpan." : ""}
            </small>
          </form>
        </div>
      </div>
    </section>
  );
}
