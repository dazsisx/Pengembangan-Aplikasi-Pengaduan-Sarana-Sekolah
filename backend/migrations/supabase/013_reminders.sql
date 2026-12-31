begin;
alter table facilink.notifikasi_admin
  add column if not exists hari date,
  add column if not exists estimasi date;
create unique index if not exists pengingat_harian
  on facilink.notifikasi_admin(admin_id,laporan_id,hari);

create or replace view facilink.jadwal_tunda as
select l.id,l.nomor,l.judul,p.estimasi,w.hari,
  case when p.estimasi<w.hari then 'melewati_estimasi'
       when p.estimasi=w.hari then 'penanganan_hari_ini'
       else 'penanganan_besok' end jenis
from facilink.laporan l
cross join (select (statement_timestamp() at time zone 'Asia/Jakarta')::date hari) w
cross join lateral (
  select (rencana->>'tanggal')::date estimasi
  from facilink.penugasan
  where laporan_id=l.id and rencana->>'jenis'='tunda'
  order by id desc limit 1
) p
where l.penanganan='tunda' and l.status='diverifikasi'
  and p.estimasi<=w.hari+1;
revoke all on facilink.jadwal_tunda from public,anon,authenticated;

do $m$
declare
  f text := pg_get_functiondef('facilink.api_007(text,jsonb)'::regprocedure);
  k text := 'when ''admin.notifications'' then';
begin
  if strpos(f,'jadwal_tunda')>0 then return; end if;
  if strpos(f,'''penundaan''')=0 or strpos(f,k)=0
     or strpos(f,'where n.admin_id=actor')=0
     or strpos(f,'return next statistik(q);')=0 then
    raise exception 'Periksa SQL 007 sampai 012';
  end if;
  f := replace(f,k,k||$s$
    insert into notifikasi_admin as a(admin_id,laporan_id,hari,estimasi,jenis)
    select actor,j.id,j.hari,j.estimasi,j.jenis from jadwal_tunda j
    where not exists (select 1 from notifikasi_admin x
      where x.admin_id=actor and x.laporan_id=j.id
      and x.hari=j.hari and x.estimasi=j.estimasi)
    order by j.id
    on conflict(admin_id,laporan_id,hari) do update
    set estimasi=excluded.estimasi,jenis=excluded.jenis,dibaca=false,dibuat=now()
    where a.estimasi is distinct from excluded.estimasi;
  $s$);
  f := replace(f,'where n.admin_id=actor',$s$where n.admin_id=actor
    and (n.hari is null or exists(
      select 1 from jadwal_tunda j where j.id=n.laporan_id
      and j.hari=n.hari and j.estimasi=n.estimasi))
  $s$);
  f := replace(f,'return next statistik(q);',$s$
    return next statistik(q)||jsonb_build_object('terlambat',(
      select count(*) from jadwal_tunda j join saring(q) r on r.id=j.id
      where j.estimasi<j.hari));
  $s$);
  execute f;
end
$m$;
commit;
