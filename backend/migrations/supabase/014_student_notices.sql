begin;
alter table facilink.notifikasi add column if not exists lewat date;
create unique index if not exists satu_lewat
on facilink.notifikasi(laporan_id,lewat) where lewat is not null;

do $m$
declare
  f text := pg_get_functiondef('facilink.api_007(text,jsonb)'::regprocedure);
  k text := 'pid:=(q->>''petugas_id'')::int;';
begin
  if strpos(f,'jadwal_diubah')>0 then return; end if;
  if strpos(f,'jadwal_tunda')=0 or strpos(f,k)=0 or strpos(f,'if operation like ''admin.%'' then')=0 then
    raise exception 'Periksa SQL 013';
  end if;
  f := replace(f,k,$s$
    if q?'petugas_id' then
      declare
        l laporan%rowtype;
        r jsonb := q->'rencana';
        lama date;
        baru date;
        jenis_pesan text;
        isi text;
      begin
        select * into l from laporan where id=rid;
        if l.penanganan='tunda' then
          select (rencana->>'tanggal')::date into lama
          from penugasan where laporan_id=rid and rencana->>'jenis'='tunda'
          order by id desc limit 1;
        end if;
        if lama<(now() at time zone 'Asia/Jakarta')::date then
          insert into notifikasi(siswa_id,laporan_id,jenis,pesan,lewat)
          values(l.siswa_id,rid,'terlambat',l.judul||' — Estimasi '
            ||to_char(lama,'DD/MM/YYYY')||' sudah terlewati.',lama)
          on conflict do nothing;
        end if;
        if r->>'jenis'='tunda' then
          baru:=(r->>'tanggal')::date;
          if lama is null then
            jenis_pesan:='ditunda';
            isi:='Estimasi '||to_char(baru,'DD/MM/YYYY')||'. '||(r->>'alasan');
          elsif lama<>baru then
            if nullif(trim(r->>'perubahan'),'') is null then
              raise exception 'Alasan perubahan wajib' using errcode='23514';
            end if;
            jenis_pesan:='jadwal_diubah';
            isi:=to_char(lama,'DD/MM/YYYY')||' → '||to_char(baru,'DD/MM/YYYY')
              ||'. '||(r->>'perubahan');
          end if;
        elsif l.penanganan='tunda' then
          jenis_pesan:='dilanjutkan';
          isi:='Penundaan berakhir. Pantau perkembangan di detail laporan.';
        end if;
        if jenis_pesan is not null then
          insert into notifikasi(siswa_id,laporan_id,jenis,pesan)
          values(l.siswa_id,rid,jenis_pesan,'FL-'||lpad(l.nomor::text,greatest(3,length(l.nomor::text)),'0')||' · '||l.judul||' — '||isi);
        end if;
      end;
    end if;
  $s$||k);
  execute replace(f, 'if operation like ''admin.%'' then', $s$
    if operation='notices' then
      insert into notifikasi(siswa_id,laporan_id,jenis,pesan,lewat)
      select l.siswa_id,l.id,'terlambat',l.judul||' — Estimasi '
        ||to_char(j.estimasi,'DD/MM/YYYY')||' sudah terlewati.',j.estimasi
      from jadwal_tunda j join laporan l on l.id=j.id
      where l.siswa_id=(params->>0)::uuid and j.estimasi<j.hari
      and not exists(select 1 from notifikasi n where n.laporan_id=l.id and n.lewat=j.estimasi)
      order by l.id on conflict do nothing;
    end if;
    if operation like 'admin.%' then$s$);
end
$m$;
commit;
