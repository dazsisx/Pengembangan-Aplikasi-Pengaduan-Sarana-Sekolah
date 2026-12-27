import type { Metadata } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/plus-jakarta-sans";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "FaciLink — Pengaduan Fasilitas Sekolah",
  description:
    "Laporkan kerusakan fasilitas sekolah dan pantau perbaikannya lewat FaciLink.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
