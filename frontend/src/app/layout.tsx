import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/playfair-display/wght-italic.css";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "Facilink — Pengaduan Fasilitas Sekolah dan Kampus",
  description:
    "Laporkan kerusakan fasilitas sekolah atau kampus dan pantau perbaikannya lewat Facilink.",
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
