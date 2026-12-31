# API admin FaciLink

## Instalasi

Jika 001–006 sudah terpasang, buat cadangan lalu jalankan seluruh isi [007_admin.sql](../migrations/supabase/007_admin.sql) **sekali** lewat SQL Editor proyek Supabase yang sama. Tunggu sukses sebelum menjalankan backend baru. Migrasi menggunakan transaksi, memindahkan implementasi RPC lama ke schema privat dan mempertahankan nama RPC publik. Jangan menjalankan ulang 006 setelah itu. Pengguna lama tetap aktif dan laporan lama mendapat prioritas sedang.

Dari folder backend jalankan `npm install`, `npm test`, lalu `npm run dev`. Pertahankan .env yang ada. API lokal memakai http://127.0.0.1:4000/api. Login melalui POST /api/login dengan login dan password. Kirim header `Authorization: Bearer <token>` untuk semua rute di bawah. Hak admin ditentukan oleh akun di database.

## Operasi admin

Semua path dalam tabel berawalan `/api/admin`. Gunakan JSON kecuali untuk impor. Daftar memakai `page=1` dan 30 baris per halaman. PATCH menerima sebagian kolom, kecuali yang dinyatakan wajib. ID siswa dan laporan berbentuk UUID, ID master berupa bilangan positif.

| Metode dan path | Fungsi atau kolom |
|---|---|
| GET /dashboard | Total, jumlah per status, tren mingguan dan bulanan WIB, kategori dan lokasi teratas, laporan terbaru dan mendesak, rata-rata rating dan 5 aktivitas admin terbaru lintas periode |
| GET /siswa | Filter cari (nama/NIS), kelas, aktif=true atau false |
| GET /siswa/:id | Profil, jumlah laporan, poin dan badge. Gunakan GET /api/laporan?nis=... untuk histori |
| PATCH /siswa/:id | login (NIS), nama, kelas, aktif. Menonaktifkan akun mempertahankan histori |
| PATCH /siswa/:id/password | password baru. Reset, perubahan NIS dan perubahan aktif membatalkan sesi lama |
| POST /siswa/impor | multipart/form-data, field file |
| GET /kategori, /lokasi, /gedung, /lantai | Termasuk data nonaktif. Lokasi memakai tersedia sebagai penanda aktif di hasil baca |
| PATCH /kategori/:id | nama, aktif |
| PATCH /gedung/:id | nama, aktif, kode_objek |
| PATCH /lantai/:id | nama, aktif, kode_objek, gedung_id |
| PATCH /lokasi/:id | nama, aktif, kode_objek, lantai_id. null melepas kode atau lantai |
| GET /ruang-kelas, DELETE /ruang-kelas/:kelas | Daftar atau lepas pemetaan kelas. Gunakan URL encoding untuk spasi |
| POST /petugas | nama dan keahlian wajib, kontak opsional. Petugas tidak memiliki akun login |
| GET /petugas | Termasuk jumlah tugas aktif |
| PATCH /petugas/:id | nama, keahlian, kontak, aktif. Alihkan tugas aktif sebelum menonaktifkan |
| PATCH /laporan/:id | prioritas atau petugas_id, catatan opsional |
| GET /penugasan | Riwayat perubahan, filter laporan_id dan petugas_id |
| GET /ulasan | Rating, komentar, status beres dan nomor laporan per siklus penyelesaian |
| GET /notifikasi | Laporan baru, dukungan, bukti tambahan, ulasan dan pemeriksaan ulang. Tambah ?belum=true untuk pesan belum dibaca |
| PATCH /notifikasi/:id | Tandai notifikasi milik sendiri dibaca |
| GET /aktivitas | Log login, perubahan data, tindak lanjut laporan dan permintaan ekspor |
| GET dan PATCH /pengaturan | nama, alamat, email, telepon, logo_url, mobile_url, model_url dan model_versi |
| PATCH /profil | nama admin sendiri |
| PATCH /password | password_lama dan password baru, lalu login ulang |
| DELETE /sesi | Cabut semua sesi admin sendiri |
| GET /rekap | format=pdf atau format=xlsx, maksimal 5.000 laporan. Gunakan rentang lebih pendek jika melebihi batas |

### Contoh alur

1. Tambah akun lewat POST /api/siswa atau impor Excel. Tambah kategori, gedung, lantai dan lokasi lewat POST /api/kategori, /api/gedung, /api/lantai dan /api/lokasi. GET di path tersebut hanya menampilkan pilihan aktif. Lokasi di lantai atau gedung nonaktif tidak dapat dipakai untuk pengaduan baru.
2. Periksa GET /api/laporan?status=menunggu. Untuk keadaan mendesak kirim `{"prioritas":"darurat"}` lewat PATCH /api/admin/laporan/:id. Pilihan lain adalah rendah, sedang dan tinggi. Status final tidak bisa ditugaskan atau diubah prioritasnya.
3. Verifikasi melalui PATCH /api/laporan/:id/status dengan `{"status":"diverifikasi","pesan":"Sudah diperiksa"}`. Tambah petugas melalui POST /api/admin/petugas dengan `{"nama":"Petugas contoh","keahlian":"Kelistrikan"}`.
4. Gunakan ID hasil langkah sebelumnya pada PATCH /api/admin/laporan/:id, misalnya `{"petugas_id":1,"catatan":"Periksa sakelar"}`. Penugasan hanya saat diverifikasi atau diproses. Ganti ID untuk mengalihkan tugas atau kirim null untuk melepasnya. Catatan penugasan hanya bagi admin. Gunakan endpoint umpan balik untuk mengirim pesan kepada siswa.
5. Lanjutkan status diproses lalu selesai dengan bukti foto. Untuk menambahkan foto sesudah selesai, gunakan POST /api/laporan/:id/foto-sesudah dengan multipart/form-data berisi penyelesaian_id dari histori selesai terakhir dan berkas foto pada field foto. Total maksimal tiga foto per penyelesaian. Lihat README untuk aturan upload. Buka GET /api/laporan/:id untuk foto sebelum dan sesudah, histori serta ulasan.

### Filter dan berkas

GET /api/laporan untuk admin, /api/admin/dashboard dan /api/admin/rekap menerima filter yang sama. Pilih satu periode berupa tanggal YYYY-MM-DD, bulan YYYY-MM, tahun YYYY atau pasangan dari dan sampai YYYY-MM-DD (inklusif, berdasarkan waktu pembuatan laporan dalam WIB). Filter lain meliputi nis, siswa, kategori_id, lokasi_id, lantai_id, gedung_id, petugas_id, status dan prioritas. Contoh `GET /api/admin/rekap?format=xlsx&bulan=2026-12&status=selesai`. Ekspor meliputi seluruh hasil filter, tanpa mengikuti page.

Gunakan [template impor](template-siswa.xlsx) berisi satu sheet dengan kolom nis, nama, kelas, password. Isi 1–50 siswa mulai baris kedua, tanpa formula. Simpan NIS dan password sebagai teks agar nol di depan tetap ada. Gunakan password unik minimal 10 karakter dan maksimal 72 byte. Batas berkas XLSX 1 MiB dan isi terurai 4 MiB. Satu NIS duplikat membatalkan seluruh impor. Lindungi file yang berisi password dan hapus setelah distribusi aman.

### Sekolah dan denah

GET /api/sekolah dan GET /api/peta/model tersedia bagi pengguna yang sudah login. URL pengaturan harus HTTPS, gunakan null untuk melepasnya. Model memakai URL file .glb yang sudah dihosting. Simpan nama objek Blender melalui kode_objek dan PUT /api/lokasi/:id/peta. GET /api/peta menyertakan darurat untuk lokasi dengan laporan darurat terbuka. Pengaturan ini disediakan untuk integrasi berikutnya. Website yang ada masih memakai konfigurasi sendiri.

Respons 400 menandakan masukan salah, 401 sesi tidak valid, 403 role tidak sesuai atau password lama salah, 404 data tidak ditemukan, 409 konflik, 422 rekap terlalu besar.
