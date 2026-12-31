-- Sesudah 008. Status kehadiran berlaku sampai admin mengubahnya.
begin;
alter table facilink.petugas add column if not exists hadir boolean not null default true;

-- Pertahankan operasi lain dan hak akses fungsi privat dari migrasi 008.
do $migration$
declare
  definition text := pg_get_functiondef('facilink.api_007(text,jsonb)'::regprocedure);
  edit_sql constant text := 'update petugas t set nama=';
  assign_sql constant text := 'from petugas where id=pid and aktif for update';
begin
  if strpos(definition, 'hadir=coalesce') > 0 and
     strpos(definition, 'id=pid and aktif and hadir for update') > 0 then
    return;
  end if;
  if strpos(definition, edit_sql)=0 or strpos(definition, assign_sql)=0 then
    raise exception 'Definisi fungsi petugas berbeda. Periksa migrasi 007 dan 008.';
  end if;
  definition := replace(definition, edit_sql,
    'update petugas t set hadir=coalesce((q->>''hadir'')::boolean,t.hadir),nama=');
  -- Periksa kehadiran dalam transaksi yang juga mengunci baris petugas.
  definition := replace(definition, assign_sql,
    'from petugas where id=pid and aktif and hadir for update');
  execute definition;
end
$migration$;
commit;
