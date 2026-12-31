# API Facilink

Gunakan Node 24 dari folder backend. Server mengakses PostgreSQL Supabase melalui Supabase SDK dan RPC HTTPS. Login memakai bcrypt dan JWT milik aplikasi. PGlite hanya dipakai untuk tes.

## Konfigurasi

1. Di SQL Editor Supabase jalankan file migrations/supabase/001_facilink.sql sampai 015_vendor.sql satu per satu dalam urutan nomor. Jalankan tiap file sekali. Jika sudah sampai 014, cukup jalankan 015 sebelum memulai backend baru. Schema facilink harus tetap privat. Untuk instalasi baru pastikan schema tersebut belum ada.
2. Jalankan npm install. Repo lama melacak node_modules, jadi periksa perubahan Git sebelum commit.
3. Salin .env.example ke .env (PowerShell di Windows menggunakan perintah di bawah). Jika .env sudah ada, jangan timpa file tersebut. Semua rahasia hanya untuk backend.
4. Isi SUPABASE_URL (Project URL HTTPS) dan SUPABASE_SECRET_KEY (sb_secret_...) dari proyek yang sama. Aktifkan Data API untuk public. Fungsi public.facilink_api hanya untuk service_role. Jangan masukkan secret key ke web atau mobile.
5. Isi JWT_SECRET dengan hasil acak dari perintah Node di bawah. Isi tiga CLOUDINARY_* dari dashboard Cloudinary. WEB_ORIGIN harus sesuai asal web admin.
6. Jika belum ada admin, tentukan ADMIN_EMAIL dan ADMIN_PASSWORD (10 karakter minimum, maksimal 72 byte), jalankan npm run admin sekali, lalu hapus dua nilai tersebut dari .env. Jalankan npm run dev. Untuk produksi gunakan npm start dengan env server.

~~~powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
~~~

## Alur HTTP

Semua rute memakai awalan /api. Gunakan JSON dan Authorization: Bearer <token> kecuali saat login. Token berlaku 8 jam.

| Metode dan rute | Pengguna | Data atau fungsi |
|---|---|---|
| POST /login | Semua | login (email admin atau NIS/NIM) dan password |
| GET /me | Keduanya | Profil |
| POST /siswa | Admin | login, nama, kelas, password |
| GET /kategori dan GET /lokasi | Keduanya | Daftar pilihan |
| POST /kategori dan POST /lokasi | Admin | nama, khusus lokasi boleh tambah kode_objek unik untuk Blender |
| POST /laporan | Siswa | judul, deskripsi, kategori_id, lokasi_id. Untuk foto pakai multipart/form-data dengan field foto berulang, maksimal 3 JPEG/PNG/WebP masing-masing 5 MiB |
| GET /laporan | Keduanya | Admin melihat semua, siswa hanya miliknya. 30 per halaman |
| GET /laporan/:id | Keduanya | Detail, histori, tautan foto Cloudinary bertanda tangan. Jaga tautan ini tetap privat karena bisa digunakan ulang |
| PUT /laporan/:id | Pemilik | Ganti empat field teks dan ID saat menunggu. Foto tetap |
| PATCH /laporan/:id/status | Admin | status dan pesan wajib. Untuk selesai sertakan foto (multipart/form-data) |
| POST /laporan/:id/umpan-balik | Admin | pesan tanpa perubahan status |
| GET /notifikasi | Siswa | Maksimal 50 pembaruan belum dibaca |
| PATCH /notifikasi/:id | Pemilik | Tandai dibaca |

Buat lokasi dan akun siswa lewat admin sebelum mencoba pengiriman pertama. Ambil ID dari daftar kategori dan lokasi. Contoh permintaan siswa tanpa foto jika kedua ID tersedia:

~~~json
{"judul":"Kipas macet","deskripsi":"Baling-baling tidak berputar","kategori_id":1,"lokasi_id":1}
~~~

Gunakan UUID id dari respons sebagai :id laporan. Nomor urut nomor untuk tampilan. Status menunggu → diverifikasi → diproses → selesai, atau menunggu → ditolak. Contoh pembaruan admin:

~~~json
{"status":"diverifikasi","pesan":"Kerusakan sudah diperiksa petugas."}
~~~

Filter GET /api/laporan?bulan=2026-12&kategori_id=1&page=1 memakai WIB. Gunakan tanggal=2026-12-25 sebagai pengganti bulan. Filter lainnya meliputi siswa (sebagian nama), nis, lokasi_id dan status.

Jalankan npm test tanpa kredensial. Tes memakai database sementara dan simulasi Cloudinary. Sebelum publikasi uji koneksi asli, gunakan HTTPS dan batasi laju login serta unggahan di gateway.

## Migrasi lanjutan dan rute fitur

Cadangkan data sebelum migrasi. Jalankan skrip lengkap termasuk BEGIN dan COMMIT.
Pertahankan 001. Hentikan API versi lama selama migrasi.

1. **002_explore.sql** menambahkan gedung, lantai, pemetaan kelas dan ringkasan laporan aktif. Lokasi lama tetap tersedia.
2. **003_support.sql** menambahkan dukungan dan kotak masuk per siswa. Notifikasi lama disalin dari histori. Pakai ID notifikasi yang baru saat menandai dibaca.
3. **004_impact.sql** memberikan poin verifikasi untuk laporan lama berstatus diverifikasi, diproses atau selesai. Badge yang memenuhi syarat langsung diterbitkan.
4. **005_compare.sql** menyimpan foto pada histori, menambahkan permintaan bukti dan ulasan. Foto hasil lama yang belum tersedia akan tampil sebagai array kosong.
5. **006_supabase_api.sql** menyediakan operasi backend melalui Supabase SDK. Akses tabel tetap privat.
6. **007_admin.sql** menambah operasi admin, data petugas, pengaturan sekolah, statistik, notifikasi, log dan versi sesi. Lihat [panduan API admin](docs/admin.md) dan [template Excel](docs/template-siswa.xlsx).

### Explore
- GET /api/gedung, /api/lantai, /api/lokasi untuk pengguna yang login. Admin POST ke rute yang sama. Gedung dan lantai memerlukan nama serta kode_objek sesuai Blender. Lantai juga memerlukan gedung_id. Lokasi boleh menyertakan lantai_id dan kode_objek. Gunakan nama lokasi unik, misalnya Gedung A - 101.
- Admin PUT /api/lokasi/:id/peta dengan kode_objek dan lantai_id (null untuk luar gedung). PUT /api/ruang-kelas dengan kelas dan lokasi_id untuk pintasan sesuai kelas akun.
- GET /api/peta?gedung_id=1&lantai_id=1&cari=101 menerima filter opsional. Tiap ruangan memuat kelas_saya dan jumlah laporan per status aktif. Prioritas indikator diproses, diverifikasi, menunggu, lalu netral. Data ini untuk integrasi model, tanpa file 3D.

### Support
- Siswa GET /api/laporan/serupa?lokasi_id=1&kategori_id=1 sebelum mengirim. Maksimum 30 laporan aktif siswa lain. Kecocokan berdasarkan kategori dan lokasi saja. Tanpa judul, nama, pesan dan foto.
- POST /api/laporan/:id/dukungan untuk mendukung, DELETE untuk membatalkan. Satu kali per siswa per laporan aktif. Dukungan dihapus bila lokasi atau kategori diubah. Detail privat tetap hanya untuk pemilik dan admin.
- GET /api/notifikasi memuat jenis laporan, dukungan dan badge. Notifikasi dukungan hanya memuat perubahan status. Semua notifikasi diakses dalam aplikasi, tanpa push.

### Impact
- GET /api/impact untuk poin, level, statistik dan progres lima badge siswa sendiri. GET /api/impact/poin?page=1 untuk riwayat.
- Verifikasi +10, bukti tambahan atas permintaan admin +5, ulasan +5, konfirmasi berhasil +5. Tiap aktivitas hanya dihitung sekali per laporan, termasuk setelah pemeriksaan ulang.
- Observer mulai 0, Contributor 50, Guardian 150, Changemaker 300, Sarana Hero 500.

### Compare
- Admin POST /api/laporan/:id/minta-bukti dengan pesan pada tahap diverifikasi atau diproses. Pemilik POST /api/laporan/:id/bukti dengan multipart foto untuk menjawab.
- Admin PATCH /api/laporan/:id/status dengan multipart status=selesai, pesan dan 1–3 foto hasil (maksimal 5 MiB per file). Format foto sama dengan laporan awal.
- GET /api/laporan/:id memuat foto awal pada foto, hasil terakhir pada sesudah dan seluruh siklus pada histori. Gunakan id entri histori selesai terbaru sebagai penyelesaian_id.
- Siswa pemilik POST /api/laporan/:id/ulasan, contoh JSON {"penyelesaian_id":12,"rating":4,"komentar":"Sudah menyala","beres":true}. Rating 1–5 dan komentar wajib. Jika beres bernilai false, status kembali diproses dan komentar tercatat untuk admin. Hanya satu ulasan per siklus.

### Foto tambahan dan petugas

Jalankan `migrations/supabase/008_completion_photos.sql` setelah migrasi 007. Migrasi ini menambahkan tiga petugas contoh jika namanya belum terdaftar dan mengizinkan admin menambahkan foto pada penyelesaian terakhir. Total maksimal tiga foto per penyelesaian.

### Kehadiran petugas

Setelah 009, jalankan `migrations/supabase/010_daily_attendance.sql`. Konfirmasi Hadir atau Absen berlaku sampai 00.00 WIB. API mengembalikan hadir null jika tanggal_hadir bukan hari ini. Hanya petugas aktif yang dikonfirmasi hadir hari ini bisa menerima tugas baru. Tugas lama tetap tersimpan. Gunakan PATCH `/api/admin/petugas/:id` dengan `{"hadir":false}` untuk menandai absen atau `{"hadir":true}` untuk menandai hadir.

### Penanganan laporan
Jalankan 011_assignment.sql setelah 010. PATCH /api/admin/laporan/:id menerima rencana dengan jenis tunda atau eksternal. Untuk eksternal sertakan nama, kontak, tanggal (YYYY-MM-DD), biaya opsional dalam rupiah dan catatan internal opsional. Rencana menggantikan petugas internal. Mengirim petugas_id (termasuk null) menghapus rencana aktif. Penundaan hanya berlaku saat diverifikasi. Setelah 011 jalankan 012_delay.sql. Untuk tunda, sertakan alasan (maksimal 500 karakter) dan tanggal (YYYY-MM-DD, minimal hari ini WIB). Siswa bisa melihat alasan dan tanggal selama penundaan aktif. Rincian vendor tetap privat.

### Pengingat penundaan
Jalankan 013_reminders.sql sesudah 012. Saat admin membuka aplikasi, API notifikasi memeriksa estimasi terbaru dalam WIB. Pengingat H-1, hari H dan keterlambatan disimpan maksimal satu per admin, laporan dan hari. Mengubah tanggal memperbarui pengingat. Jadwal lama disembunyikan. Dashboard menghitung laporan yang melewati estimasi sesuai periode laporan. Pengingat hanya di dalam aplikasi, tanpa cron.

### Notifikasi penundaan siswa
Jalankan 014_student_notices.sql setelah 013. Perubahan tanggal penundaan wajib menyertakan rencana.perubahan (1–500 karakter). Hanya pelapor menerima pemberitahuan penundaan, perubahan tanggal, keterlambatan (sekali per laporan dan tanggal WIB), serta kelanjutan penanganan. Keterlambatan diperiksa saat membaca notifikasi dan saat penugasan berubah.

### Estimasi teknisi eksternal
Jalankan 015_vendor.sql sesudah 014. Selama laporan diverifikasi atau diproses, estimasi teknisi eksternal mengikuti pengingat WIB yang sama dengan penundaan. Perubahan tanggal vendor memerlukan rencana.perubahan (1–500 karakter) yang dibaca siswa. Kontak, biaya dan catatan vendor tetap internal. Pengingat berhenti saat selesai atau dialihkan, dan jadwal baru berlaku jika ada.
