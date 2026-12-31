do $m$
declare
  f text := pg_get_functiondef('facilink.api_007(text,jsonb)'::regprocedure);
  old_part text := $s$'penanganan',l.penanganan)$s$;
begin
  if strpos(f,'''penundaan''') > 0 then return; end if;
  if strpos(f,old_part)=0 then
    raise exception 'Jalankan SQL 011 terlebih dahulu';
  end if;
  execute replace(f,old_part,$s$'penanganan',l.penanganan,
    'penundaan',case when l.penanganan='tunda' then (
      select jsonb_build_object(
        'alasan',p.rencana->>'alasan',
        'tanggal',p.rencana->>'tanggal'
      )
      from penugasan p
      where p.laporan_id=l.id and p.rencana->>'jenis'='tunda'
      order by p.id desc limit 1
    ) end)$s$);
end
$m$;
