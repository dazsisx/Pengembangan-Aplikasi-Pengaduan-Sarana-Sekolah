-- Jalankan setelah 001–005. Data API hanya membuka RPC untuk service_role.
begin;
create or replace function public.facilink_api(operation text, params jsonb)
returns setof jsonb language plpgsql security definer
set search_path = pg_catalog, pg_temp as $$
declare item record;
begin
  case operation
    when 'list_gedung' then
      for item in
        select * from facilink.gedung order by nama
      loop return next to_jsonb(item); end loop;
    when 'list_lantai' then
      for item in
        select * from facilink.lantai order by nama
      loop return next to_jsonb(item); end loop;
    when 'list_lokasi' then
      for item in
        select * from facilink.lokasi order by nama
      loop return next to_jsonb(item); end loop;
    when 'list_kategori' then
      for item in
        select * from facilink.kategori order by nama
      loop return next to_jsonb(item); end loop;
    when 'create_user' then
      for item in
        insert into facilink.users(login,nama,kelas,password_hash,role) values((params->>0)::text,(params->>1)::text,(params->>2)::text,(params->>3)::text,(params->>4)::text) returning id,login,nama,kelas,role
      loop return next to_jsonb(item); end loop;
    when 'login' then
      for item in
        select * from facilink.users where login=(params->>0)::text
      loop return next to_jsonb(item); end loop;
    when 'profile' then
      for item in
        select id,login,nama,kelas,role from facilink.users where id=(params->>0)::uuid
      loop return next to_jsonb(item); end loop;
    when 'request_evidence' then
      for item in
        with changed as (
        update facilink.laporan set minta_bukti=true where id=(params->>0)::uuid and status in ('diverifikasi','diproses')
        and not minta_bukti returning id)
        insert into facilink.histori(laporan_id,aktor_id,pesan) select id,(params->>1)::uuid,(params->>2)::text from changed returning id
      loop return next to_jsonb(item); end loop;
    when 'pending_evidence' then
      for item in
        select id from facilink.laporan where id=(params->>0)::uuid and siswa_id=(params->>1)::uuid and minta_bukti
      loop return next to_jsonb(item); end loop;
    when 'send_evidence' then
      for item in
        with changed as (
        update facilink.laporan set minta_bukti=false where id=(params->>0)::uuid and siswa_id=(params->>1)::uuid and minta_bukti returning id
        ), reward as (insert into facilink.riwayat_poin(siswa_id,laporan_id,aktivitas)
        select (params->>1)::uuid,id,'bukti' from changed on conflict do nothing)
        insert into facilink.histori(laporan_id,aktor_id,pesan,dibaca,foto)
        select id,(params->>1)::uuid,'Bukti tambahan',true,array(select jsonb_array_elements_text((params->>2)::text::jsonb)) from changed returning id
      loop return next to_jsonb(item); end loop;
    when 'review' then
      for item in
        select facilink.ulas((params->>0)::uuid,(params->>1)::uuid,(params->>2)::integer,(params->>3)::integer,(params->>4)::text,(params->>5)::boolean) as ok
      loop return next to_jsonb(item); end loop;
    when 'add_building' then
      for item in
        insert into facilink.gedung(nama,kode_objek) values((params->>0)::text,(params->>1)::text) returning *
      loop return next to_jsonb(item); end loop;
    when 'add_floor' then
      for item in
        insert into facilink.lantai(nama,kode_objek,gedung_id) values((params->>0)::text,(params->>1)::text,(params->>2)::integer) returning *
      loop return next to_jsonb(item); end loop;
    when 'add_room' then
      for item in
        insert into facilink.lokasi(nama,kode_objek,lantai_id) values((params->>0)::text,(params->>1)::text,(params->>2)::integer) returning *
      loop return next to_jsonb(item); end loop;
    when 'add_category' then
      for item in
        insert into facilink.kategori(nama) values((params->>0)::text) returning *
      loop return next to_jsonb(item); end loop;
    when 'map_room' then
      for item in
        update facilink.lokasi set kode_objek=(params->>0)::text,lantai_id=(params->>1)::integer where id=(params->>2)::integer returning *
      loop return next to_jsonb(item); end loop;
    when 'map_class' then
      for item in
        insert into facilink.ruang_kelas(kelas,lokasi_id) values((params->>0)::text,(params->>1)::integer)
        on conflict(kelas) do update set lokasi_id=excluded.lokasi_id returning *
      loop return next to_jsonb(item); end loop;
    when 'map' then
      for item in
        select p.*, coalesce(k.lokasi_id=p.id,false) as kelas_saya,
        case when diproses>0 then 'diproses' when diverifikasi>0 then 'diverifikasi'
        when menunggu>0 then 'menunggu' else 'netral' end as indikator
        from facilink.peta p left join facilink.ruang_kelas k on k.kelas=(params->>0)::text
        where ((params->>1)::integer is null or gedung_id=(params->>1)::integer) and ((params->>2)::integer is null or lantai_id=(params->>2)::integer)
        and strpos(lower(concat_ws(' ',gedung,lantai,nama,kode_objek)),lower((params->>3)::text))>0
        order by gedung,lantai,nama
      loop return next to_jsonb(item); end loop;
    when 'impact' then
      for item in
        select count(*)::int as laporan,
        count(*) filter(where status='selesai')::int as selesai,
        count(*) filter(where status='diproses')::int as diproses,
        (select coalesce(sum(poin),0)::int from facilink.riwayat_poin where siswa_id=(params->>0)::uuid) as poin
        from facilink.laporan where siswa_id=(params->>0)::uuid
      loop return next to_jsonb(item); end loop;
    when 'badges' then
      for item in
        select a.*,u.dibuat as diperoleh,
        (select count(*)::int from facilink.riwayat_poin p where p.siswa_id=(params->>0)::uuid and p.aktivitas=a.aktivitas) as progres
        from facilink.achievement a left join facilink.user_achievement u on u.nama=a.nama and u.siswa_id=(params->>0)::uuid order by a.nama
      loop return next to_jsonb(item); end loop;
    when 'points' then
      for item in
        select * from facilink.riwayat_poin where siswa_id=(params->>0)::uuid order by dibuat desc,laporan_id,aktivitas limit 30 offset (params->>1)::integer
      loop return next to_jsonb(item); end loop;
    when 'detail' then
      for item in
        select l.deskripsi,l.foto, (select count(*)::int from facilink.dukungan_laporan d where d.laporan_id=l.id) as dukungan,l.minta_bukti,l.id,l.nomor,l.judul,l.status,l.dibuat,l.siswa_id,l.kategori_id,l.lokasi_id,
        u.nama as siswa,u.login as nis,k.nama as kategori,r.nama as lokasi
        from facilink.laporan l join facilink.users u on u.id=l.siswa_id
        join facilink.kategori k on k.id=l.kategori_id join facilink.lokasi r on r.id=l.lokasi_id where l.id=(params->>0)::uuid and ((params->>1)::uuid is null or l.siswa_id=(params->>1)::uuid)
      loop return next to_jsonb(item); end loop;
    when 'reports' then
      for item in
        select (select count(*)::int from facilink.dukungan_laporan d where d.laporan_id=l.id) as dukungan,l.minta_bukti,l.id,l.nomor,l.judul,l.status,l.dibuat,l.siswa_id,l.kategori_id,l.lokasi_id,
        u.nama as siswa,u.login as nis,k.nama as kategori,r.nama as lokasi
        from facilink.laporan l join facilink.users u on u.id=l.siswa_id
        join facilink.kategori k on k.id=l.kategori_id join facilink.lokasi r on r.id=l.lokasi_id
        where ((params->>0)::uuid is null or l.siswa_id=(params->>0)::uuid)
        and ((params->>1)::integer is null or l.kategori_id=(params->>1)::integer) and ((params->>2)::integer is null or l.lokasi_id=(params->>2)::integer)
        and ((params->>3)::text is null or u.login=(params->>3)::text) and ((params->>4)::text is null or strpos(lower(u.nama),lower((params->>4)::text))>0)
        and ((params->>5)::facilink.tahap is null or l.status=(params->>5)::facilink.tahap)
        and ((params->>6)::text is null or (l.dibuat >= ((params->>6)::text::date::timestamp at time zone 'Asia/Jakarta')
        and l.dibuat < (((params->>6)::text::date + case when (params->>7)::boolean then interval '1 day' else interval '1 month' end) at time zone 'Asia/Jakarta')))
        order by l.dibuat desc,l.nomor desc limit 30 offset (params->>8)::integer
      loop return next to_jsonb(item); end loop;
    when 'submit' then
      for item in
        insert into facilink.laporan(judul,deskripsi,kategori_id,lokasi_id,siswa_id,foto)
        values((params->>0)::text,(params->>1)::text,(params->>2)::integer,(params->>3)::integer,(params->>4)::uuid,array(select jsonb_array_elements_text((params->>5)::text::jsonb))) returning id,nomor,status
      loop return next to_jsonb(item); end loop;
    when 'history' then
      for item in
        select h.id,h.status,h.pesan,h.dibuat,h.dibaca,h.foto,v.rating,v.komentar,v.beres,u.nama,u.role
        from facilink.histori h join facilink.users u on u.id=h.aktor_id left join facilink.ulasan_perbaikan v on v.penyelesaian_id=h.id where h.laporan_id=(params->>0)::uuid order by h.id
      loop return next to_jsonb(item); end loop;
    when 'edit' then
      for item in
        update facilink.laporan set judul=(params->>0)::text,deskripsi=(params->>1)::text,kategori_id=(params->>2)::integer,lokasi_id=(params->>3)::integer
        where id=(params->>4)::uuid and siswa_id=(params->>5)::uuid and status='menunggu' returning id,nomor,status
      loop return next to_jsonb(item); end loop;
    when 'transition' then
      for item in
        with changed as (
        update facilink.laporan set status=(params->>0)::facilink.tahap,minta_bukti=case when (params->>0)::facilink.tahap='diproses' then minta_bukti else false end where id=(params->>1)::uuid and status=(params->>2)::facilink.tahap returning id,status
        ) insert into facilink.histori(laporan_id,aktor_id,status,pesan,foto)
        select id,(params->>3)::uuid,status,(params->>4)::text,array(select jsonb_array_elements_text((params->>5)::text::jsonb)) from changed
        returning id,laporan_id,status,pesan,dibuat
      loop return next to_jsonb(item); end loop;
    when 'feedback' then
      for item in
        insert into facilink.histori(laporan_id,aktor_id,pesan) values((params->>0)::uuid,(params->>1)::uuid,(params->>2)::text) returning *
      loop return next to_jsonb(item); end loop;
    when 'similar' then
      for item in
        select l.id,l.nomor,l.status,l.dibuat,k.nama as kategori,r.nama as lokasi,
        count(d.siswa_id)::int as dukungan,coalesce(bool_or(d.siswa_id=(params->>0)::uuid),false) as didukung
        from facilink.laporan l join facilink.kategori k on k.id=l.kategori_id
        join facilink.lokasi r on r.id=l.lokasi_id
        left join facilink.dukungan_laporan d on d.laporan_id=l.id
        where l.siswa_id<>(params->>0)::uuid and l.lokasi_id=(params->>1)::integer and l.kategori_id=(params->>2)::integer and l.status not in ('selesai','ditolak')
        group by l.id,k.nama,r.nama order by l.dibuat desc limit 30
      loop return next to_jsonb(item); end loop;
    when 'support' then
      for item in
        insert into facilink.dukungan_laporan(laporan_id,siswa_id)
        select id,(params->>1)::uuid from facilink.laporan where id=(params->>0)::uuid and siswa_id<>(params->>1)::uuid
        and status not in ('selesai','ditolak') for update returning laporan_id
      loop return next to_jsonb(item); end loop;
    when 'unsupport' then
      for item in
        delete from facilink.dukungan_laporan where laporan_id=(params->>0)::uuid and siswa_id=(params->>1)::uuid returning laporan_id
      loop return next to_jsonb(item); end loop;
    when 'notices' then
      for item in
        select * from facilink.notifikasi where siswa_id=(params->>0)::uuid and not dibaca order by id desc limit 50
      loop return next to_jsonb(item); end loop;
    when 'read_notice' then
      for item in
        with marked as (
        update facilink.notifikasi set dibaca=true where id=(params->>0)::integer and siswa_id=(params->>1)::uuid returning id,histori_id
        ), sync_history as (
        update facilink.histori set dibaca=true where id in (select histori_id from marked)
        ) select id from marked
      loop return next to_jsonb(item); end loop;
    when 'health' then
      for item in
        select 1 as ready from (select count(*) from facilink.ulasan_perbaikan where false) check_schema
      loop return next to_jsonb(item); end loop;
    else raise exception 'Operasi tidak dikenal';
  end case;
end $$;
revoke all on function public.facilink_api(text,jsonb) from public, anon, authenticated;
grant execute on function public.facilink_api(text,jsonb) to service_role;
notify pgrst, 'reload schema';
commit;
