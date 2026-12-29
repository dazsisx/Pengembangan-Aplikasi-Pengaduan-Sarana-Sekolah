# Denah SMK Lentera Karya 6.4.1

Setelah migrasi 001–007, periksa kode yang sudah ada di Supabase SQL Editor dengan hak pengelola.

```sql
select id, nama, kode_objek, aktif from facilink.gedung;
select id, nama, kode_objek, gedung_id, aktif from facilink.lantai;
select id, nama, kode_objek, lantai_id, tersedia from facilink.lokasi;
```

Bandingkan dengan daftar di `denah-6.4.1.sql`. Untuk lokasi lama yang sama, cocokkan kode melalui menu Gedung & Ruangan agar ID dan riwayatnya tetap dipakai. Periksa khususnya GEDUNG_UTAMA dan LANTAI_1 sampai LANTAI_3. Jika nama **dan** kode berbeda, skrip bisa menambah lokasi kedua untuk tempat fisik yang sama.

Jalankan skrip secara manual bila perlu. Skrip hanya menambahkan baris. Konflik nama atau kode dilewati, termasuk kode lama yang dinonaktifkan. Jika lantai tidak ditemukan, lokasi yang membutuhkan lantai itu dilewati. Semua objek yang ditambahkan ikut muncul sebagai pilihan lokasi pada formulir umum.

Peta menggunakan `GET /api/peta` dengan pencocokan persis `kode_objek`. Cocokkan hasilnya dengan kunci `items` di `frontend/src/components/denah/catalog.json` tanpa filter admin. Setiap fasilitas punya `lokasi_id` sendiri. Jumlah laporan ruangan tidak menjumlahkan laporan peralatan di dalamnya. Lokasi yang belum cocok tidak bisa langsung dilaporkan dari denah.

Viewer memakai paket lokal di `frontend/public/denah/models`. Pengaturan URL model tunggal dari `/api/peta/model` tidak mengatur paket modular ini.
