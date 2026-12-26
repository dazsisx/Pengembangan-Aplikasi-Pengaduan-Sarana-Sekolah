begin;
set local search_path = facilink;
create table riwayat_poin (
  siswa_id uuid not null references users,
  laporan_id uuid not null references laporan,
  aktivitas text not null check(aktivitas in ('verifikasi','bukti','ulasan','konfirmasi')),
  poin integer generated always as (case when aktivitas='verifikasi' then 10 else 5 end) stored,
  dibuat timestamptz not null default now(),
  primary key(laporan_id,aktivitas)
);
create index on riwayat_poin(siswa_id,aktivitas);
create table achievement (
  nama text primary key, aktivitas text not null, target integer not null check(target>0)
);
insert into achievement values ('First Step','verifikasi',1),('School Guardian','verifikasi',10),
('Sharp Eye','bukti',1),('Good Reviewer','ulasan',5),('Changemaker','konfirmasi',5);
create table user_achievement (
  siswa_id uuid references users, nama text references achievement,
  dibuat timestamptz not null default now(), primary key(siswa_id,nama)
);
create function cek_badge() returns trigger language plpgsql set search_path=facilink as $$
begin
  perform 1 from users where id=new.siswa_id for no key update;
  with baru as (
    insert into user_achievement(siswa_id,nama)
    select new.siswa_id,nama from achievement where aktivitas=new.aktivitas
    and target <= (select count(*) from riwayat_poin where siswa_id=new.siswa_id and aktivitas=new.aktivitas)
    on conflict do nothing returning nama
  )
  insert into notifikasi(siswa_id,laporan_id,jenis,pesan)
  select new.siswa_id,new.laporan_id,'badge','Badge baru: '||nama from baru;
  return new;
end $$;
create trigger badge after insert on riwayat_poin for each row execute function cek_badge();

create function beri_verifikasi() returns trigger language plpgsql set search_path=facilink as $$
begin
  insert into riwayat_poin(siswa_id,laporan_id,aktivitas)
  values(new.siswa_id,new.id,'verifikasi') on conflict do nothing;
  return new;
end $$;
create trigger verifikasi after update of status on laporan for each row
when(new.status='diverifikasi') execute function beri_verifikasi();
insert into riwayat_poin(siswa_id,laporan_id,aktivitas)
select siswa_id,id,'verifikasi' from laporan where status in ('diverifikasi','diproses','selesai');
commit;
