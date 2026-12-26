-- Jalankan sekali lewat Supabase SQL Editor. Jangan expose schema ini ke Data API.
begin;
create schema facilink;
revoke all on schema facilink from public;
set local search_path = facilink;

create table users (
  id uuid primary key default gen_random_uuid(),
  login text unique not null,
  nama text not null,
  kelas text,
  role text not null check(role in ('admin','siswa')),
  password_hash text not null
);
create table kategori (
  id integer generated always as identity primary key,
  nama text unique not null
);
create table lokasi (
  id integer generated always as identity primary key,
  nama text unique not null,
  kode_objek text unique
);
insert into kategori(nama) values ('Elektronik'),('Furnitur'),('Bangunan'),('Sanitasi'),('Lainnya');

create type tahap as enum ('menunggu','diverifikasi','diproses','selesai','ditolak');
create table laporan (
  id uuid primary key default gen_random_uuid(),
  nomor integer generated always as identity unique,
  siswa_id uuid not null references users,
  kategori_id integer not null references kategori,
  lokasi_id integer not null references lokasi,
  judul text not null,
  deskripsi text not null,
  foto text[] not null default '{}' check(cardinality(foto)<=3),
  status tahap not null default 'menunggu',
  dibuat timestamptz not null default now()
);
create index on laporan(dibuat desc,nomor desc);
create index on laporan(siswa_id,dibuat desc);
create index on laporan(kategori_id,dibuat desc);
create index on laporan(lokasi_id,status);

-- Status null berarti umpan balik tanpa perubahan tahap.
create table histori (
  id integer generated always as identity primary key,
  laporan_id uuid not null references laporan,
  aktor_id uuid not null references users,
  status tahap,
  pesan text not null check(length(trim(pesan))>0),
  dibuat timestamptz not null default now(),
  dibaca boolean not null default false
);
create index on histori(laporan_id,id);
create function catat_laporan() returns trigger language plpgsql as $$
begin
  insert into facilink.histori(laporan_id,aktor_id,status,pesan,dibaca)
  values(new.id,new.siswa_id,new.status,'Laporan dikirim',true);
  return new;
end $$;
create trigger laporan_baru after insert on laporan
for each row execute function catat_laporan();
commit;
