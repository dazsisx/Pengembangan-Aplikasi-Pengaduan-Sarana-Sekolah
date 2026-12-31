-- Run after 007_admin.sql. Preserve existing staff and previous repair cycles.
begin;
set local search_path=pg_catalog,facilink,pg_temp;
lock table facilink.petugas in share row exclusive mode;
insert into facilink.petugas(nama,keahlian)
select s.* from (values
 ('Bima Pratama','Elektronik dan AC'),
 ('Dewi Lestari','Furnitur dan bangunan'),
 ('Rizki Maulana','Sanitasi dan perpipaan')
) s(nama,keahlian)
where not exists (select from facilink.petugas p where lower(trim(p.nama))=lower(s.nama));

do $$
begin
 if to_regprocedure('facilink.api_007(text,jsonb)') is null then
   alter function public.facilink_api(text,jsonb) rename to api_007;
   alter function public.api_007(text,jsonb) set schema facilink;
   revoke all on function facilink.api_007(text,jsonb) from public,anon,authenticated,service_role;
 end if;
end $$;
create or replace function public.facilink_api(operation text, params jsonb)
returns setof jsonb language plpgsql security definer
set search_path=pg_catalog,facilink,pg_temp as $$
declare actor uuid; rid uuid; completion integer; photos text[];
begin
 if operation is distinct from 'admin.completion_photos' then
   return query select * from facilink.api_007(operation,params);
   return;
 end if;
 actor:=(params->>0)::uuid;
 rid:=(params->>1)::uuid;
 completion:=(params->>2)::int;
 if not exists(select from users where id=actor and role='admin' and aktif)
   then raise insufficient_privilege; end if;
 perform 1 from laporan where id=rid and status='selesai' for update;
 if not found then return; end if;
 photos:=array(select jsonb_array_elements_text((params->>3)::jsonb));
 if cardinality(photos) not between 1 and 3 then return; end if;
 update histori set foto=foto||photos
 where id=completion and id=(select max(h.id) from histori h where h.laporan_id=rid and h.status='selesai')
   and cardinality(foto)+cardinality(photos)<=3;
 if not found then return; end if;
 insert into aktivitas_admin(admin_id,aksi,objek) values(actor,operation,rid::text);
 return next jsonb_build_object('id',completion);
end $$;
revoke all on function public.facilink_api(text,jsonb) from public,anon,authenticated;
grant execute on function public.facilink_api(text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
