begin;
set local search_path = saranaku;
alter table laporan add column minta_bukti boolean not null default false;
alter table histori add column foto text[] not null default '{}' check(cardinality(foto)<=3);
create table ulasan_perbaikan (
  penyelesaian_id integer primary key references histori,
  rating integer not null check(rating between 1 and 5),
  komentar text not null,
  beres boolean not null,
  dibuat timestamptz not null default now()
);

-- Kunci laporan dan kaitkan ulasan dengan satu siklus penyelesaian saja.
create function ulas(p_id uuid, p_siswa uuid, p_histori integer, nilai integer, catatan text, beres boolean)
returns boolean language plpgsql set search_path=saranaku as $$
begin
  perform 1 from laporan where id=p_id and siswa_id=p_siswa and status='selesai' for update;
  if not found or p_histori is distinct from
    (select max(id) from histori where laporan_id=p_id and status='selesai') then
    return false;
  end if;
  insert into ulasan_perbaikan(penyelesaian_id,rating,komentar,beres)
  values(p_histori,nilai,catatan,beres) on conflict do nothing;
  if not found then return false; end if;
  insert into riwayat_poin(siswa_id,laporan_id,aktivitas) values(p_siswa,p_id,'ulasan') on conflict do nothing;
  if beres then
    insert into riwayat_poin(siswa_id,laporan_id,aktivitas) values(p_siswa,p_id,'konfirmasi') on conflict do nothing;
  else
    update laporan set status='diproses' where id=p_id;
    insert into histori(laporan_id,aktor_id,status,pesan,dibaca)
    values(p_id,p_siswa,'diproses','Pemeriksaan ulang: '||catatan,true);
  end if;
  return true;
end $$;
commit;
