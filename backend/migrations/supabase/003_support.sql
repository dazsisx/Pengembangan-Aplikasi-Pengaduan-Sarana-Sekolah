begin;
set local search_path = saranaku;
create table dukungan_laporan (
  laporan_id uuid references laporan,
  siswa_id uuid references users,
  dibuat timestamptz not null default now(),
  primary key(laporan_id,siswa_id)
);
create index on dukungan_laporan(siswa_id);
-- Dukungan berlaku untuk kombinasi kategori dan lokasi yang dipilih.
create function bersihkan_dukungan() returns trigger language plpgsql as $$
begin
  delete from saranaku.dukungan_laporan where laporan_id=new.id;
  return new;
end $$;
create trigger pindah_lokasi after update of kategori_id,lokasi_id on laporan
for each row when(old.kategori_id<>new.kategori_id or old.lokasi_id<>new.lokasi_id)
execute function bersihkan_dukungan();

create table notifikasi (
  id integer generated always as identity primary key,
  siswa_id uuid not null references users,
  laporan_id uuid not null references laporan,
  histori_id integer references histori,
  jenis text not null,
  pesan text not null,
  status tahap,
  dibuat timestamptz not null default now(),
  dibaca boolean not null default false
);
create index on notifikasi(siswa_id,id desc) where not dibaca;
insert into notifikasi(siswa_id,laporan_id,histori_id,jenis,pesan,status,dibuat,dibaca)
select l.siswa_id,l.id,h.id,'laporan',h.pesan,h.status,h.dibuat,h.dibaca
from histori h join laporan l on l.id=h.laporan_id
where h.aktor_id<>l.siswa_id order by h.id;

create function kabari_siswa() returns trigger language plpgsql set search_path=saranaku as $$
declare pemilik uuid;
begin
  select siswa_id into pemilik from laporan where id=new.laporan_id;
  if new.aktor_id<>pemilik then
    insert into notifikasi(siswa_id,laporan_id,histori_id,jenis,pesan,status)
    values(pemilik,new.laporan_id,new.id,'laporan',new.pesan,new.status);
  end if;
  -- Pendukung tidak menerima pesan bebas, foto, atau identitas pelapor.
  if new.status is not null then
    insert into notifikasi(siswa_id,laporan_id,jenis,pesan,status)
    select siswa_id,laporan_id,'dukungan','Status laporan yang didukung: '||new.status,new.status
    from dukungan_laporan where laporan_id=new.laporan_id;
  end if;
  return new;
end $$;
create trigger kabari after insert on histori for each row execute function kabari_siswa();
commit;
