-- Sekali saja, sesudah 006. Seluruh perubahan berada dalam satu transaksi.
begin;
set local search_path=facilink,pg_catalog;
alter table users add column aktif boolean not null default true,
  add column versi integer not null default 0;
alter table kategori add column aktif boolean not null default true;
alter table gedung add column aktif boolean not null default true;
alter table lantai add column aktif boolean not null default true;
alter table lokasi add column tersedia boolean not null default true;
-- peta.aktif sudah dipakai untuk jumlah laporan terbuka.
create view lokasi_aktif as
select r.id from lokasi r left join lantai f on f.id=r.lantai_id
left join gedung g on g.id=f.gedung_id
where r.tersedia and coalesce(f.aktif,true) and coalesce(g.aktif,true);

create table petugas (
 id integer generated always as identity primary key,
 nama text not null, keahlian text not null, kontak text,
 aktif boolean not null default true
);
alter table laporan add column prioritas text not null default 'sedang'
 check(prioritas in ('rendah','sedang','tinggi','darurat')),
 add column petugas_id integer references petugas;
create index on laporan(petugas_id,status);
create index on laporan(prioritas,dibuat desc);
create index on laporan(status,dibuat desc);
create table penugasan (
 id integer generated always as identity primary key,
 laporan_id uuid not null references laporan, admin_id uuid not null references users,
 petugas_id integer references petugas, prioritas text not null,
 catatan text, dibuat timestamptz not null default now()
);
create index on penugasan(laporan_id,id desc);
create index on penugasan(petugas_id,id desc);
create table pengaturan (
 tunggal boolean primary key default true check(tunggal),
 nama text, alamat text, telepon text, email text, logo_url text, mobile_url text,
 model_url text, model_versi text, diperbarui timestamptz default now()
);
insert into pengaturan default values;
create table aktivitas_admin (
 id integer generated always as identity primary key,
 admin_id uuid not null references users, aksi text not null, objek text,
 dibuat timestamptz not null default now()
);
create index on aktivitas_admin(admin_id,id desc);
create table notifikasi_admin (
 id integer generated always as identity primary key,
 admin_id uuid not null references users, laporan_id uuid not null references laporan,
 jenis text not null, dibaca boolean not null default false, dibuat timestamptz not null default now()
);
create index on notifikasi_admin(admin_id,id desc);
create function berita_admin() returns trigger language plpgsql set search_path=pg_catalog,facilink as $$
declare target uuid; jenis_event text;
begin
 case tg_table_name
 when 'laporan' then target:=new.id; jenis_event:='laporan_baru';
 when 'dukungan_laporan' then target:=new.laporan_id; jenis_event:='dukungan';
 when 'histori' then
   if new.pesan<>'Bukti tambahan' or new.status is not null or
      not exists(select from users where id=new.aktor_id and role='siswa') then return new; end if;
   target:=new.laporan_id; jenis_event:='bukti';
 when 'ulasan_perbaikan' then
   select laporan_id into target from histori where id=new.penyelesaian_id;
   jenis_event:=case when new.beres then 'ulasan' else 'pemeriksaan_ulang' end;
 end case;
 insert into notifikasi_admin(admin_id,laporan_id,jenis)
 select id,target,jenis_event from users where role='admin' and aktif;
 return new;
end $$;
create trigger berita after insert on laporan for each row execute function berita_admin();
create trigger berita after insert on dukungan_laporan for each row execute function berita_admin();
create trigger berita after insert on histori for each row execute function berita_admin();
create trigger berita after insert on ulasan_perbaikan for each row execute function berita_admin();

-- Bila perbaikan dibuka ulang, jangan menugaskan petugas yang sudah keluar.
create function cek_petugas() returns trigger language plpgsql set search_path=pg_catalog,facilink as $$
begin
 if new.status='diproses' and old.status='selesai' and new.petugas_id is not null then
   perform 1 from petugas where id=new.petugas_id and aktif for update;
   if not found then new.petugas_id:=null; end if;
 end if;
 return new;
end $$;
create trigger cek_petugas before update of status on laporan for each row execute function cek_petugas();

create function cek_pilihan() returns trigger language plpgsql set search_path=pg_catalog,facilink as $$
begin
 if not exists(select from lokasi_aktif where id=new.lokasi_id)
 or not exists(select from kategori where id=new.kategori_id and aktif)
 then raise exception 'Pilihan tidak aktif' using errcode='23514'; end if;
 return new;
end $$;
create trigger cek_pilihan before insert or update of kategori_id,lokasi_id on laporan
for each row execute function cek_pilihan();

-- Satu sumber filter untuk dashboard, rekap dan ekspor.
create view ringkasan as
select l.id,l.nomor,l.judul,l.dibuat,l.status,l.prioritas,l.siswa_id,u.login nis,u.nama siswa,
 u.kelas,l.kategori_id,k.nama kategori,l.lokasi_id,r.nama lokasi,f.id lantai_id,f.nama lantai,
 g.id gedung_id,g.nama gedung,l.petugas_id,t.nama petugas,l.minta_bukti
from laporan l join users u on u.id=l.siswa_id join kategori k on k.id=l.kategori_id
join lokasi r on r.id=l.lokasi_id left join lantai f on f.id=r.lantai_id
left join gedung g on g.id=f.gedung_id left join petugas t on t.id=l.petugas_id;

create function saring(q jsonb) returns setof ringkasan language sql stable as $$
 select * from facilink.ringkasan r where
 (q->>'dari' is null or dibuat >= ((q->>'dari')::date::timestamp at time zone 'Asia/Jakarta'))
 and (q->>'sampai' is null or dibuat < (((q->>'sampai')::date+1)::timestamp at time zone 'Asia/Jakarta'))
 and (q->>'nis' is null or nis=q->>'nis')
 and (q->>'siswa' is null or strpos(lower(siswa),lower(q->>'siswa'))>0)
 and (q->>'status' is null or status=(q->>'status')::facilink.tahap)
 and (q->>'prioritas' is null or prioritas=q->>'prioritas')
 and (q->>'kategori_id' is null or kategori_id=(q->>'kategori_id')::int)
 and (q->>'gedung_id' is null or gedung_id=(q->>'gedung_id')::int)
 and (q->>'lantai_id' is null or lantai_id=(q->>'lantai_id')::int)
 and (q->>'lokasi_id' is null or lokasi_id=(q->>'lokasi_id')::int)
 and (q->>'petugas_id' is null or petugas_id=(q->>'petugas_id')::int)
$$;

create function statistik(q jsonb) returns jsonb language sql stable as $$
 with data as materialized (select * from facilink.saring(q)),
 tren as (select periode,date_trunc(periode,dibuat at time zone 'Asia/Jakarta')::date awal,count(*) jumlah
 from data cross join (values ('week'),('month')) p(periode) group by 1,2)
 select jsonb_build_object(
 'total',(select count(*) from data),
 'status',(select jsonb_object_agg(s,(select count(*) from data where status=s))
   from unnest(enum_range(null::facilink.tahap)) s),
 'tren',coalesce((select jsonb_agg(t order by awal,periode) from tren t),'[]'),
 'kategori',coalesce((select jsonb_agg(x) from (select kategori,count(*) jumlah from data group by kategori order by jumlah desc,kategori limit 10)x),'[]'),
 'lokasi',coalesce((select jsonb_agg(x) from (select lokasi,count(*) jumlah from data group by lokasi order by jumlah desc,lokasi limit 10)x),'[]'),
 'terbaru',coalesce((select jsonb_agg(x) from (select * from data order by dibuat desc,nomor desc limit 5)x),'[]'),
 'mendesak',coalesce((select jsonb_agg(x) from (select * from data where status not in ('selesai','ditolak')
 and prioritas in ('tinggi','darurat') order by prioritas='darurat' desc,dibuat limit 10)x),'[]'),
 'rating',(select round(avg(v.rating),2) from data d join facilink.histori h on h.laporan_id=d.id
 join facilink.ulasan_perbaikan v on v.penyelesaian_id=h.id))
$$;

-- Pertahankan operasi 006 di schema privat. Hanya RPC publik yang dipanggil backend.
alter function public.facilink_api(text,jsonb) set schema facilink;
revoke all on function facilink.facilink_api(text,jsonb) from public,anon,authenticated,service_role;
create function public.facilink_api(operation text, params jsonb)
returns setof jsonb language plpgsql security definer
set search_path=pg_catalog,facilink,pg_temp as $$
declare
 actor uuid; q jsonb; result jsonb; target text; skip_rows int; rid uuid; pid int;
begin
 if operation like 'admin.%' then
   actor:=(params->>0)::uuid;
   if not exists(select from users where id=actor and role='admin' and aktif)
     then raise insufficient_privilege; end if;
   q:=params->1;
   skip_rows:=coalesce((q->>'offset')::int,0);
   target:=q->>'id';
 end if;
 case operation
 when 'login' then
   return query select to_jsonb(u) from users u where login=params->>0 and aktif;
 when 'profile' then
   return query select jsonb_build_object('id',id,'login',login,'nama',nama,'kelas',kelas,'role',role)
    from users where id=(params->>0)::uuid and aktif and versi=coalesce((params->>1)::int,0);
 when 'list_kategori' then return query select to_jsonb(k) from kategori k where aktif order by nama;
 when 'list_gedung' then return query select to_jsonb(g) from gedung g where aktif order by nama;
 when 'list_lantai' then return query select to_jsonb(f) from lantai f join gedung g on g.id=f.gedung_id where f.aktif and g.aktif order by f.nama;
 when 'list_lokasi' then return query select to_jsonb(r) from lokasi r join lokasi_aktif a using(id) order by nama;
 when 'map' then
   return query select m || jsonb_build_object('darurat',exists(select from laporan l where l.lokasi_id=a.id
      and l.prioritas='darurat' and l.status not in ('selesai','ditolak')))
    from facilink.facilink_api(operation,params) m join lokasi_aktif a on a.id=(m->>'id')::int;
 when 'admin.reports' then
   return query select to_jsonb(r)||jsonb_build_object('dukungan',(select count(*) from dukungan_laporan where laporan_id=r.id))
      from saring(q) r order by dibuat desc,nomor desc limit 30 offset skip_rows;
 when 'detail','reports' then
     return query select m||jsonb_build_object('prioritas',l.prioritas)||
      case when operation='detail' and params->>1 is null then jsonb_build_object('petugas_id',l.petugas_id,'petugas',t.nama)
       else '{}'::jsonb end
      from facilink.facilink_api(operation,params) m join laporan l on l.id=(m->>'id')::uuid
      left join petugas t on t.id=l.petugas_id order by l.dibuat desc,l.nomor desc;
 when 'model' then return query select jsonb_build_object('model_url',model_url,'model_versi',model_versi) from pengaturan;
 when 'school' then return query select to_jsonb(p)-'tunggal'-'model_url'-'model_versi' from pengaturan p;
 when 'admin.login' then result:=jsonb_build_object('ok',true);
 when 'admin.profile' then
   update users set nama=q->>'nama' where id=actor returning jsonb_build_object('id',id,'nama',nama) into result;
 when 'admin.password','admin.revoke' then
   update users set versi=versi+1,password_hash=coalesce(q->>'password_hash',password_hash)
   where id=actor and (operation='admin.revoke' or versi=(q->>'versi')::int)
   returning jsonb_build_object('ok',true) into result;
 when 'admin.dashboard' then return next statistik(q);
 when 'admin.export' then
   return next (select coalesce(jsonb_agg(x),'[]') from
     (select * from saring(q) order by dibuat desc,nomor desc limit 5001)x);
   if q->>'format' is not null then insert into aktivitas_admin(admin_id,aksi,objek) values(actor,operation,q->>'format'); end if;
 when 'admin.students' then
   return query select jsonb_build_object('id',u.id,'login',login,'nama',nama,'kelas',kelas,'aktif',aktif,
      'jumlah_laporan',(select count(*) from laporan where siswa_id=u.id),
      'poin',(select coalesce(sum(poin),0) from riwayat_poin where siswa_id=u.id),
      'badge',(select coalesce(jsonb_agg(b.nama),'[]') from user_achievement b where b.siswa_id=u.id))
   from users u where role='siswa' and (target is null or id=target::uuid)
    and (q->>'kelas' is null or kelas=q->>'kelas')
    and (q->>'aktif' is null or aktif=(q->>'aktif')::boolean)
    and strpos(lower(nama||' '||login),lower(coalesce(q->>'cari','')))>0
   order by login limit 30 offset skip_rows;
 when 'admin.import' then
   insert into users(login,nama,kelas,password_hash,role)
    select login,nama,kelas,password_hash,'siswa' from jsonb_to_recordset(q->'rows')
    as input(login text,nama text,kelas text,password_hash text);
   result:=jsonb_build_object('jumlah',jsonb_array_length(q->'rows'));
   target:=result->>'jumlah';
 when 'admin.student','admin.reset' then
   update users set login=coalesce(q->>'login',login),nama=coalesce(q->>'nama',nama),
     kelas=coalesce(q->>'kelas',kelas),aktif=coalesce((q->>'aktif')::boolean,aktif),
     password_hash=coalesce(q->>'password_hash',password_hash),
     versi=versi+case when q?'password_hash' or q?'aktif' or q?'login' then 1 else 0 end
   where id=target::uuid and role='siswa'
   returning jsonb_build_object('id',id,'login',login,'nama',nama,'kelas',kelas,'aktif',aktif) into result;
 when 'admin.master' then
   if q->>'table' not in ('gedung','lantai','kategori','lokasi') then raise invalid_parameter_value; end if;
   return query execute format('select to_jsonb(t) from facilink.%I t order by nama limit 30 offset $1',q->>'table') using skip_rows;
 when 'admin.kategori' then
   update kategori k set nama=coalesce(q->>'nama',nama),aktif=coalesce((q->>'aktif')::boolean,aktif)
    where id=target::int returning to_jsonb(k) into result;
 when 'admin.gedung' then
   update gedung g set nama=coalesce(q->>'nama',nama),kode_objek=coalesce(q->>'kode_objek',kode_objek),
    aktif=coalesce((q->>'aktif')::boolean,aktif) where id=target::int returning to_jsonb(g) into result;
 when 'admin.lantai' then
   update lantai f set nama=coalesce(q->>'nama',nama),kode_objek=coalesce(q->>'kode_objek',kode_objek),
    gedung_id=coalesce((q->>'gedung_id')::int,gedung_id),aktif=coalesce((q->>'aktif')::boolean,aktif)
    where id=target::int returning to_jsonb(f) into result;
 when 'admin.lokasi' then
   update lokasi r set nama=coalesce(q->>'nama',nama),tersedia=coalesce((q->>'aktif')::boolean,tersedia),
    kode_objek=case when q?'kode_objek' then q->>'kode_objek' else kode_objek end,
    lantai_id=case when q?'lantai_id' then (q->>'lantai_id')::int else lantai_id end
    where id=target::int returning to_jsonb(r) into result;
 when 'admin.classes' then return query select to_jsonb(k) from ruang_kelas k order by kelas limit 30 offset skip_rows;
 when 'admin.unmap' then delete from ruang_kelas k where kelas=target returning to_jsonb(k) into result;
 when 'admin.staff' then
   return query select to_jsonb(t)||jsonb_build_object('tugas_aktif',(select count(*) from laporan where petugas_id=t.id
    and status in ('diproses','diverifikasi'))) from petugas t order by nama,id limit 30 offset skip_rows;
 when 'admin.new_staff' then
   insert into petugas as t(nama,keahlian,kontak) values(q->>'nama',q->>'keahlian',q->>'kontak') returning to_jsonb(t) into result;
 when 'admin.edit_staff' then
   perform 1 from petugas where id=target::int for update;
   if (q->>'aktif')::boolean=false and exists(select from laporan where petugas_id=target::int and status in ('diproses','diverifikasi'))
    then raise exception 'Masih bertugas' using errcode='P0002'; end if;
   update petugas t set nama=coalesce(q->>'nama',nama),keahlian=coalesce(q->>'keahlian',keahlian),
    kontak=coalesce(q->>'kontak',kontak),aktif=coalesce((q->>'aktif')::boolean,aktif)
    where id=target::int returning to_jsonb(t) into result;
 when 'admin.assign' then
   rid:=target::uuid;
   perform 1 from laporan where id=rid and status not in ('ditolak','selesai')
     and (not(q?'petugas_id') or status in ('diverifikasi','diproses')) for update;
   if not found then raise exception 'Tahap tidak sesuai' using errcode='P0002'; end if;
   pid:=(q->>'petugas_id')::int;
   if pid is not null then
    perform 1 from petugas where id=pid and aktif for update;
    if not found then raise exception 'Petugas tidak aktif' using errcode='P0002'; end if;
   end if;
   update laporan set prioritas=coalesce(q->>'prioritas',prioritas),
     petugas_id=case when q?'petugas_id' then pid else petugas_id end where id=rid;
   insert into penugasan as p(laporan_id,admin_id,petugas_id,prioritas,catatan)
    select id,actor,petugas_id,prioritas,q->>'catatan' from laporan where id=rid returning to_jsonb(p) into result;
 when 'admin.assignments' then
   return query select to_jsonb(p)||jsonb_build_object('petugas',t.nama,'judul',l.judul,'status',l.status)
    from penugasan p left join petugas t on t.id=p.petugas_id join laporan l on l.id=p.laporan_id
    where (target is null or p.laporan_id=target::uuid) and (q->>'petugas_id' is null or p.petugas_id=(q->>'petugas_id')::int)
    order by p.id desc limit 30 offset skip_rows;
 when 'admin.reviews' then
   return query select to_jsonb(v)||jsonb_build_object('laporan_id',l.id,'judul',l.judul,'nomor',l.nomor)
    from ulasan_perbaikan v join histori h on h.id=v.penyelesaian_id join laporan l on l.id=h.laporan_id
    order by v.dibuat desc,v.penyelesaian_id desc limit 30 offset skip_rows;
 when 'admin.notifications' then
   return query select to_jsonb(n)||jsonb_build_object('judul',l.judul,'nomor',l.nomor)
    from notifikasi_admin n join laporan l on l.id=n.laporan_id where n.admin_id=actor
    and (not coalesce((q->>'belum')::boolean,false) or not dibaca) order by n.id desc limit 30 offset skip_rows;
 when 'admin.read' then
   update notifikasi_admin n set dibaca=true where admin_id=actor and id=target::int returning to_jsonb(n) into result;
 when 'admin.logs' then
   return query select to_jsonb(a)||jsonb_build_object('admin',u.nama) from aktivitas_admin a join users u on u.id=a.admin_id
   order by a.id desc limit 30 offset skip_rows;
 when 'admin.settings' then return query select to_jsonb(p)-'tunggal' from pengaturan p;
 when 'admin.configure' then
   update pengaturan p set nama=coalesce(q->>'nama',nama),alamat=coalesce(q->>'alamat',alamat),
    telepon=coalesce(q->>'telepon',telepon),email=coalesce(q->>'email',email),
    logo_url=case when q?'logo_url' then q->>'logo_url' else logo_url end,
    mobile_url=case when q?'mobile_url' then q->>'mobile_url' else mobile_url end,
    model_url=case when q?'model_url' then q->>'model_url' else model_url end,
    model_versi=coalesce(q->>'model_versi',model_versi),diperbarui=now()
    returning to_jsonb(p)-'tunggal' into result;
 else
   return query select * from facilink.facilink_api(operation,params);
   if found and operation in ('create_user','add_building','add_floor','add_room','add_category','map_class','map_room',
    'transition','feedback','request_evidence') then
    actor:=case operation when 'transition' then (params->>3)::uuid
     when 'feedback' then (params->>1)::uuid when 'request_evidence' then (params->>1)::uuid
     else (params->-1->>'actor')::uuid end;
    if actor is not null then
      insert into aktivitas_admin(admin_id,aksi,objek) values(actor,operation,
       case when operation='transition' then params->>1 else params->>0 end);
    end if;
   end if;
 end case;
 if result is not null then
   insert into aktivitas_admin(admin_id,aksi,objek) values(actor,operation,coalesce(target,result->>'id'));
   return next result;
 end if;
end $$;
revoke all on function public.facilink_api(text,jsonb) from public,anon,authenticated;
grant execute on function public.facilink_api(text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
