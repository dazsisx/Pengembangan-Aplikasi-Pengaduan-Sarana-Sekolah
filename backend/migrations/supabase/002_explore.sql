begin;
set local search_path = saranaku;
create table gedung (
  id integer generated always as identity primary key,
  nama text unique not null,
  kode_objek text unique not null
);
create table lantai (
  id integer generated always as identity primary key,
  gedung_id integer not null references gedung,
  nama text not null,
  kode_objek text unique not null,
  unique(gedung_id,nama)
);
-- Lokasi lama dan fasilitas luar ruangan tetap dapat dipakai.
alter table lokasi add column lantai_id integer references lantai;
create index on lokasi(lantai_id);
create table ruang_kelas (
  kelas text primary key,
  lokasi_id integer not null references lokasi
);
create view peta as
select r.*, f.nama as lantai, f.kode_objek as objek_lantai,
  g.id as gedung_id, g.nama as gedung, g.kode_objek as objek_gedung,
  count(l.id)::int as aktif,
  count(*) filter(where l.status='diproses')::int as diproses,
  count(*) filter(where l.status='diverifikasi')::int as diverifikasi,
  count(*) filter(where l.status='menunggu')::int as menunggu
from lokasi r left join lantai f on f.id=r.lantai_id
left join gedung g on g.id=f.gedung_id
left join laporan l on l.lokasi_id=r.id and l.status not in ('selesai','ditolak')
group by r.id, f.id, g.id;
commit;
