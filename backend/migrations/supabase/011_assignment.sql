begin;
alter table facilink.laporan add column if not exists penanganan text
  check (penanganan='eksternal' or (penanganan='tunda' and status='diverifikasi'));
alter table facilink.penugasan add column if not exists rencana jsonb;

do $m$
declare
  f text := pg_get_functiondef('facilink.api_007(text,jsonb)'::regprocedure);
begin
  if strpos(f,'penanganan=case')>0 then return; end if;
  if strpos(f,'tanggal_hadir=case')=0 then raise exception 'Jalankan SQL 010'; end if;

  f := replace(f,'petugas_id=case when q',
    'penanganan=case when q?''petugas_id'' then q->''rencana''->>''jenis'' else penanganan end, petugas_id=case when q');
  f := replace(f,'prioritas,catatan)','prioritas,catatan,rencana)');
  f := replace(f,'q->>''catatan'' from laporan',
    'q->>''catatan'',q->''rencana'' from laporan');
  f := replace(f,'''prioritas'',l.prioritas)',
    '''prioritas'',l.prioritas,''penanganan'',l.penanganan)');
  f := replace(f,'''petugas'',t.nama)',
    '''petugas'',t.nama,''rencana'',(select p.rencana from penugasan p
      where p.laporan_id=l.id and l.penanganan is not null and p.rencana is not null
      order by p.id desc limit 1))');
  f := replace(f,'''dukungan'',(select count(*) from dukungan_laporan where laporan_id=r.id)',
    '''penanganan'',(select penanganan from laporan where id=r.id),
     ''dukungan'',(select count(*) from dukungan_laporan where laporan_id=r.id)');
  if strpos(f,'penanganan=case')=0 or strpos(f,'select p.rencana')=0
     or strpos(f,'rencana'' from laporan')=0 then raise exception 'Periksa API 007'; end if;
  execute f;
end
$m$;
commit;
