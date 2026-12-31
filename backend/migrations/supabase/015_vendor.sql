begin;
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
  where laporan_id=l.id and rencana->>'jenis'=l.penanganan
  order by id desc limit 1
) p
where l.penanganan in ('tunda','eksternal')
  and l.status in ('diverifikasi','diproses')
  and p.estimasi<=w.hari+1;

create or replace function facilink.lewat_vendor()
returns trigger language plpgsql set search_path=pg_catalog,facilink,pg_temp as $$
begin
  insert into notifikasi(siswa_id,laporan_id,jenis,pesan,lewat)
  select old.siswa_id,old.id,'terlambat',old.judul||' — Estimasi '
    ||to_char(j.estimasi,'DD/MM/YYYY')||' sudah terlewati.',j.estimasi
  from jadwal_tunda j where j.id=old.id and j.estimasi<j.hari
  on conflict do nothing;
  return new;
end $$;
create or replace trigger lewat_vendor before update of penanganan,status
on facilink.laporan for each row when (old.penanganan='eksternal')
execute function facilink.lewat_vendor();

do $m$
declare
  f text := pg_get_functiondef('facilink.api_007(text,jsonb)'::regprocedure);
  k text := 'pid:=(q->>''petugas_id'')::int;';
begin
  if strpos(f,'vendor_ditugaskan')>0 then return; end if;
  if strpos(f,'jadwal_diubah')=0 or strpos(f,k)=0 then
    raise exception 'Periksa SQL 014';
  end if;
  f:=replace(f,'to_jsonb(n)||jsonb_build_object(',
    'to_jsonb(n)||jsonb_build_object(''penanganan'',l.penanganan,');
  execute replace(f,k,$s$
    if q->'rencana'->>'jenis'='eksternal' then
      declare
        lap laporan%rowtype;
        lama date;
        baru date:=(q->'rencana'->>'tanggal')::date;
        alasan text:=trim(q->'rencana'->>'perubahan');
      begin
        select * into lap from laporan where id=rid;
        if lap.penanganan='eksternal' then
          select (rencana->>'tanggal')::date into lama from penugasan
          where laporan_id=rid and rencana->>'jenis'='eksternal'
          order by id desc limit 1;
        end if;
        if lama is distinct from baru then
          if lama is not null and nullif(alasan,'') is null then
            raise exception 'Alasan perubahan wajib' using errcode='23514';
          end if;
          insert into notifikasi(siswa_id,laporan_id,jenis,pesan)
          values(lap.siswa_id,rid,
            case when lama is null then 'vendor_ditugaskan' else 'jadwal_diubah' end,
            lap.judul||' — Teknisi eksternal. '||
            case when lama is null then 'Estimasi '||to_char(baru,'DD/MM/YYYY')
            else to_char(lama,'DD/MM/YYYY')||' → '||to_char(baru,'DD/MM/YYYY')||'. '||alasan end);
        end if;
      end;
    end if;
  $s$||k);
end
$m$;
commit;
