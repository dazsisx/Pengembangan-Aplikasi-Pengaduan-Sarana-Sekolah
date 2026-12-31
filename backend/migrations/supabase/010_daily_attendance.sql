begin;
alter table facilink.petugas
  add column if not exists tanggal_hadir date,
  alter column hadir drop default,
  alter column hadir drop not null;

do $m$
declare
  f text := pg_get_functiondef('facilink.api_007(text,jsonb)'::regprocedure);
  hari text := '(statement_timestamp() at time zone ''Asia/Jakarta'')::date';
  data text := 'to_jsonb(t)||jsonb_build_object(''hadir'',case when t.tanggal_hadir='
               || hari || ' then t.hadir end)';
begin
  if strpos(f,'tanggal_hadir=case') > 0 then return; end if;
  if strpos(f,'set hadir=coalesce')=0
     or strpos(f,'and hadir for update')=0
     or strpos(f,'to_jsonb(t)||jsonb_build_object(''tugas_aktif''')=0 then
    raise exception 'Periksa migrasi 009';
  end if;
  f := replace(f,'set hadir=coalesce',
    'set tanggal_hadir=case when q ? ''hadir'' then ' || hari ||
    ' else t.tanggal_hadir end, hadir=coalesce');
  f := replace(f,'and hadir for update',
    'and hadir and tanggal_hadir=' || hari || ' for update');
  f := replace(f,'to_jsonb(t)||jsonb_build_object(''tugas_aktif''',
    data || '||jsonb_build_object(''tugas_aktif''');
  f := replace(f,'returning to_jsonb(t) into result',
    'returning ' || data || ' into result');
  execute f;
end
$m$;
commit;
