begin;
create schema if not exists private;
create table private.estate_admins (id uuid primary key references auth.users on delete cascade);
create table private.estate_site (
 id int primary key check(id=1), version int not null default 0,
 company jsonb not null, plots jsonb not null
);
create table private.estate_activity (
 at timestamptz default now(), actor text not null, message text not null
);
create table private.estate_inbox (
 id uuid primary key default gen_random_uuid(), at timestamptz default now(),
 stage text default 'New' check(stage in ('New','Contacted','Visit booked','Closed')), details jsonb not null
);
create table private.estate_metrics (
 slug text primary key, views bigint default 0, clicks bigint default 0
);
revoke all on all tables in schema private from public,anon,authenticated;
create function private.estate_admin() returns boolean language sql security definer stable set search_path='' as $$
 select exists(select 1 from private.estate_admins a join auth.users u using(id)
 where a.id=auth.uid() and u.email_confirmed_at is not null)
$$;
create function public.estate_public() returns jsonb language sql security definer stable set search_path='' as $$
 select jsonb_build_object('version',version,'company',company,'plots',
 coalesce((select jsonb_agg(p order by ord) from jsonb_array_elements(plots) with ordinality a(p,ord)
 where p->>'status' in ('Available','Reserved','Sold')),'[]'::jsonb))
 from private.estate_site where id=1
$$;
create function public.estate_owner() returns jsonb language plpgsql security definer stable set search_path='' as $$
begin
 if not private.estate_admin() then raise exception 'Owner access required'; end if;
 return (select to_jsonb(s)-'id' from private.estate_site s where id=1) ||
 jsonb_build_object('activity',coalesce((select jsonb_agg(a order by at desc) from (select * from private.estate_activity order by at desc limit 250) a),'[]'),
 'enquiries',coalesce((select jsonb_agg(e order by at desc) from private.estate_inbox e),'[]'),
 'metrics',coalesce((select jsonb_object_agg(slug,to_jsonb(m)-'slug') from private.estate_metrics m),'{}'));
end $$;
create function public.estate_save(expected int, content jsonb, description text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.estate_admin() then raise exception 'Owner access required'; end if;
 if jsonb_typeof(content->'plots') is distinct from 'array' or jsonb_typeof(content->'company') is distinct from 'object'
 or length(content::text)>2000000 or exists (select 1 from jsonb_array_elements(content->'plots') p
 where coalesce(p->>'status','') not in ('Draft','Archived','Available','Reserved','Sold')
 or coalesce(p->>'slug','') !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
 or coalesce((p->>'price')::bigint,0)<=0) then raise exception 'Check the listing fields'; end if;
 update private.estate_site set version=version+1,company=content->'company',plots=content->'plots' where id=1 and version=expected;
 if not found then raise exception 'Another edit was saved. Reload to review it before saving.'; end if;
 insert into private.estate_activity(actor,message) values(auth.jwt()->>'email',left(description,500));
end $$;
create function public.estate_stage(target uuid, next_stage text) returns void language plpgsql security definer set search_path='' as $$
declare subject text;
begin
 if not private.estate_admin() then raise exception 'Owner access required'; end if;
 update private.estate_inbox set stage=next_stage where id=target returning details->>'Subject' into subject;
 if not found then raise exception 'Enquiry missing'; end if;
 insert into private.estate_activity(actor,message) values(auth.jwt()->>'email','Enquiry · '||subject||' → '||next_stage);
end $$;
create function public.estate_enquiry(input jsonb) returns void language plpgsql security definer set search_path='' as $$
begin
 if length(input::text)>6000 or not (input ?& array['Name','Subject','Message']) or
 exists(select 1 from jsonb_each(input) where key not in ('Name','Subject','Message','Email','Phone','Location','Price')
 or jsonb_typeof(value)<>'string' or length(trim(value#>>'{}')) not between 1 and 1000)
 or not(input ? 'Phone' or input ? 'Email') then raise exception 'Check enquiry fields'; end if;
 if (select count(*) from private.estate_inbox where at>now()-interval '1 minute')>=30 then raise exception 'Please try again later'; end if;
 insert into private.estate_inbox(details) values(input);
end $$;
create index on private.estate_inbox(at);
create function public.estate_track(plot_slug text, kind text) returns void language plpgsql security definer set search_path='' as $$
begin
 if kind in ('views','clicks') and exists (select 1 from jsonb_array_elements(public.estate_public()->'plots') p where p->>'slug'=plot_slug) then
 insert into private.estate_metrics as m(slug,views,clicks) values(plot_slug,(kind='views')::int,(kind='clicks')::int)
 on conflict(slug) do update set views=m.views+excluded.views,clicks=m.clicks+excluded.clicks;
 end if;
end $$;
revoke all on function public.estate_public,public.estate_owner,public.estate_save,public.estate_stage,public.estate_enquiry,public.estate_track from public,anon,authenticated;
grant execute on function public.estate_owner,public.estate_save,public.estate_stage to authenticated;
grant execute on function public.estate_public,public.estate_enquiry,public.estate_track to anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('estate-photos','estate-photos',false,10485760,array['image/webp','image/jpeg','image/png']);
create function private.estate_visible_photos() returns setof text language sql stable security definer set search_path='' as $$
 with d as (select public.estate_public() j)
 select j->'company'->>'hero' from d union all
 select jsonb_array_elements_text(j->'company'->'heroSlides') from d union all
 select i->>'image' from d,jsonb_array_elements((j->'company'->'team')||(j->'company'->'updates')||(j->'company'->'testimonials')) i union all
 select jsonb_array_elements_text(p->'photos') from d,jsonb_array_elements(j->'plots') p
$$;
create policy "Published photos and owner library" on storage.objects for select to anon,authenticated
 using (bucket_id='estate-photos' and ((select private.estate_admin()) or '/api/photo/'||name in (select private.estate_visible_photos())));
create policy "Owner uploads" on storage.objects for insert to authenticated
 with check (bucket_id='estate-photos' and (select private.estate_admin()));
commit;
