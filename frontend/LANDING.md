# Landing page Facilink

Dari folder frontend, gunakan Node.js 24 dan jalankan:

```sh
npm ci --legacy-peer-deps
npm run dev
```

Buka halaman utama pada port 3000. Gunakan `npm run lint` dan `npm run build` untuk memeriksa perubahan. npm membutuhkan flag di atas karena rentang peer ESLint dari plugin bawaan proyek.

## Tautan publik

Di frontend/.env.local, isi variabel berikut bila alamat tujuan sudah tersedia. Gunakan URL HTTPS resmi. Restart dev server atau build ulang setelah mengubah nilainya.

- NEXT_PUBLIC_DOWNLOAD_URL untuk QR dan tautan unduh. Tanpa nilai, QR hanya berisi pesan demo.
- NEXT_PUBLIC_ADMIN_URL untuk halaman masuk admin. Tanpa nilai, tombol membuka informasi ketersediaan portal.

Jangan masukkan kredensial backend di sini. Nilai NEXT_PUBLIC_ dapat dibaca pengunjung.

Ilustrasi WebP di public merupakan aset statis. Pratinjau ponsel dan laporan contoh bukan data pengguna. Font Manrope, DM Sans, dan Playfair Display disajikan secara lokal melalui Fontsource. Ikon dari Lucide dan kode QR dari qrcode.react.
