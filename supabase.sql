begin;
create table rules(discount int check(discount between 1 and 100),misses int check(misses>0));
insert into rules values(50,3);
create table profiles(id uuid primary key references auth.users,name text not null,role text not null check(role in ('Buyer','Seller','NGO','Admin')),status text default 'Pending',city text not null,blocked boolean default false,alerts boolean default true);
create table sellers(id uuid primary key references profiles,address text,contact text,proof text);
create table ngos(like sellers including all,foreign key(id) references profiles);
create table listings(id uuid primary key default gen_random_uuid(),owner uuid references profiles,title text not null,photos text[] not null,qty int check(qty>=0),price int check(price>0),original int check(original>=price),starts timestamptz not null,deadline timestamptz not null,made date not null,expiry date not null,allergens text,paused boolean default false,removed boolean default false,created timestamptz default now(),check(starts<deadline and (deadline at time zone 'Asia/Karachi')::date<=expiry and made<=expiry));
create table orders(id uuid primary key default gen_random_uuid(),item uuid references listings,buyer uuid references profiles,seller uuid references profiles,status text default 'Reserved',price int,title text,deadline timestamptz,created timestamptz default now());
create table codes(id uuid primary key references orders, buyer uuid references profiles, code text, attempts int default 0);
create table ngo_requests(id uuid primary key default gen_random_uuid(),owner uuid references profiles,title text not null,photos text[],qty int check(qty>=0),total int check(total>0),urgent boolean,deadline timestamptz not null,removed boolean default false,created timestamptz default now());
create table request_fulfillments(id uuid primary key default gen_random_uuid(),item uuid references ngo_requests,seller uuid references profiles,ngo uuid references profiles,qty int check(qty>0),status text default 'Pledged',created timestamptz default now());
create table favorites(owner uuid references profiles,seller uuid references profiles,primary key(owner,seller));
create table notifications(id uuid primary key default gen_random_uuid(),owner uuid references profiles,body text,item uuid references listings,created timestamptz default now());
create table announcements(id uuid primary key default gen_random_uuid(),body text,created timestamptz default now());
create table chats(id uuid primary key,a uuid references profiles,b uuid references profiles,topic text);
create table messages(id uuid primary key default gen_random_uuid(),chat uuid references chats,owner uuid references profiles,body text check(length(body) between 1 and 2000),created timestamptz default now());
create table reviews(id uuid primary key default gen_random_uuid(),item uuid references orders,owner uuid references profiles,target uuid references profiles,rating int not null check(rating between 1 and 5),body text,unique(item,owner));
create table reports(id uuid primary key default gen_random_uuid(),owner uuid references profiles,kind text,item uuid,body text,resolved boolean default false,created timestamptz default now());
create table penalties(id uuid primary key default gen_random_uuid(),owner uuid references profiles,body text,active boolean default true,created timestamptz default now());
revoke create on schema public from public,anon,authenticated;
alter publication supabase_realtime add table messages;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('proofs','proofs',false,5242880,array['image/jpeg','image/png','application/pdf']),('food','food',true,1500000,array['image/jpeg']);
-- Keep privileged code outside the exposed REST schema. Public entry points
-- use the caller's grants. Roles always come from the protected profiles row.
create schema dastarkhan_internal;
revoke all on schema dastarkhan_internal from public, anon;
grant usage on schema dastarkhan_internal to authenticated;
create or replace function dastarkhan_internal.team() returns boolean
language sql security definer stable set search_path=pg_catalog,public,pg_temp as $$
  select exists(select from public.profiles where id=auth.uid() and role='Admin')
$$;
create or replace function dastarkhan_internal.reported() returns setof public.messages
language sql security definer stable set search_path=pg_catalog,public,pg_temp as $$
  select m.* from public.messages m
  where dastarkhan_internal.team()
    and exists(select 1 from public.reports where kind='messages' and item=m.id and not resolved)
$$;

create or replace function dastarkhan_internal.act(op text,p jsonb) returns text language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare u uuid:=auth.uid(); i uuid:=(p->>'id')::uuid; m profiles; l listings; o orders; n ngo_requests; f request_fulfillments; r text:=p->>'role'; b text:=p->>'body'; q int:=(p->>'qty')::int; d timestamptz:=(p->>'deadline')::timestamptz; today date:=(now() at time zone 'Asia/Karachi')::date; pics text[]:=array(select jsonb_array_elements_text(p->'photos')); x uuid; z reports;
begin
if u is null then raise exception 'Sign in first';end if;
select * into m from profiles where id=u for update;
if op in ('settings','join') and coalesce(length(btrim(p->>'city')),0) not between 1 and 100 then
  raise exception 'Enter your city';
end if;
if op in ('message','review','report','announce') and coalesce(length(btrim(b)),0) not between 1 and 2000 then
  raise exception 'Enter a message of up to 2000 characters';
end if;
if op in ('listing','request') then
  if q is null or q<1 or d is null or d<=now() or not isfinite(d) or coalesce(length(btrim(p->>'title')),0) not between 1 and 120 then
    raise exception 'Enter a title, positive quantity and future deadline';
  end if;
  if cardinality(pics)>5 or exists (
    select 1 from unnest(pics) pic
    where pic is null or split_part(pic,'/',1)<>u::text or not exists(
      select 1 from storage.objects where bucket_id='food' and name=pic
    )
  ) then raise exception 'Use up to five of your uploaded photos'; end if;
end if;
if op='join' and m.id is null and r in ('Buyer','Seller','NGO') then
if not exists(select 1 from auth.users where id=u and email_confirmed_at is not null and (r<>'Buyer' or lower(email) like '%@gmail.com')) then
  raise exception 'Confirm your email before registering. Buyers need Gmail.';
end if;
if coalesce(length(btrim(p->>'name')),0) not between 1 and 100 then raise exception 'Enter a name';end if;
insert into profiles(id,name,city,role,status) values(u,p->>'name',p->>'city',r,case when r='Buyer' then 'Active' else 'Pending' end);
if r<>'Buyer' then
if not exists(select from storage.objects where bucket_id='proofs' and name=p->>'proof' and split_part(name,'/',1)=u::text) or coalesce(p->>'address','')='' or coalesce(p->>'contact','')='' then raise exception 'Business details and proof required';end if;
if r='Seller' then insert into sellers values(u,p->>'address',p->>'contact',p->>'proof');else insert into ngos values(u,p->>'address',p->>'contact',p->>'proof');end if;
end if;
elsif m.id is null then raise exception 'Complete registration';
elsif op='settings' then update profiles set alerts=(p->>'alerts')::boolean,city=p->>'city' where id=u;
elsif op='report' then
  if not (
    (p->>'kind'='messages' and exists(select 1 from messages msg join chats c on c.id=msg.chat where msg.id=i and u in(c.a,c.b)))
    or (p->>'kind'='listings' and exists(select 1 from listings where id=i and not removed))
    or (p->>'kind'='ngo_requests' and exists(select 1 from ngo_requests where id=i and not removed))
    or (p->>'kind'='reviews' and exists(select 1 from reviews where id=i and not hidden))
  ) or p->>'kind' is null then raise exception 'This content is unavailable'; end if;
  insert into reports(owner,kind,item,body) values(u,p->>'kind',i,b);
elsif op='favorite' and m.role='Buyer' and exists(select from profiles where id=i and role='Seller') then
delete from favorites where owner=u and seller=i;if not found then insert into favorites values(u,i);end if;
elsif op='message' and exists(select from chats where id=i and u in(a,chats.b)) then insert into messages(chat,owner,body) values(i,u,b);
elsif op='review' then
select * into strict o from orders where id=i and status='Collected' and u in(buyer,seller);
insert into reviews(item,owner,target,rating,body) values(i,u,case when u=o.buyer then o.seller else o.buyer end,(p->>'rating')::int,b);
elsif op='reserve' and m.role='Buyer' and not m.blocked then
update listings set qty=qty-1 where id=i and qty>0 and not paused and not removed and deadline>now() and expiry>=today and exists(select from profiles where id=listings.owner and status='Verified') returning * into l;
if not found then raise exception 'Unavailable or expired';end if;
insert into orders(item,buyer,seller,price,title,deadline) values(i,u,l.owner,l.price,l.title,l.deadline) returning id into x;
insert into codes(id,buyer,code) values(x,u,lpad(((('x'||left(replace(gen_random_uuid()::text,'-',''),8))::bit(32)::bigint)%1000000)::text,6,'0'));
insert into chats values(x,u,l.owner,l.title);return x::text;
elsif op in ('Ready','Collected','Cancelled','No-show') then
select * into strict o from orders where id=i and u in(seller,buyer) and status in('Reserved','Ready') for update;
select * into strict l from listings where id=o.item for update;
if op='Cancelled' then
  if now()>=o.deadline then raise exception 'The pickup window has closed';end if;
  update listings set qty=qty+1 where id=o.item;
elsif u<>o.seller or m.status<>'Verified' then raise exception 'Seller only';
elsif op='No-show' then
if o.deadline>now() then raise exception 'Pickup still open';end if;
perform 1 from profiles where id=o.buyer for update;
insert into penalties(owner,body,order_id) values(o.buyer,'No-show',o.id);
if (select count(*) from penalties where owner=o.buyer and active and body='No-show') >= (select misses from rules) then update profiles set blocked=true where id=o.buyer;end if;
elsif now()>=o.deadline or l.expiry<today or l.removed then raise exception 'Closed or expired';
elsif op='Collected' then
if now()<l.starts then raise exception 'Pickup has not started';end if;
if not exists(select from codes where id=i and code=p->>'code' and attempts<6) then update codes set attempts=attempts+1 where id=i;return 'Invalid or locked code';end if;
end if; update orders set status=op where id=i;
elsif op='listing' and m.role='Seller' and m.status='Verified' then
if (p->>'original')::integer is null or (p->>'price')::integer is null or
   not isfinite((p->>'made')::date) or not isfinite((p->>'expiry')::date) or
   not isfinite((p->>'starts')::timestamptz) or d<=now() or (p->>'expiry')::date<today or (p->>'made')::date>today or q<=0 or cardinality(pics)=0 or coalesce(btrim(p->>'allergens'),'')='' or (p->>'price')::int*100<(p->>'original')::int*(100-(select discount from rules)) then raise exception 'Check dates, photos, quantity and discount';end if;
if i is null then
insert into listings(owner,title,photos,qty,price,original,starts,deadline,made,expiry,allergens) values(u,p->>'title',pics,q,(p->>'price')::int,(p->>'original')::int,(p->>'starts')::timestamptz,d,(p->>'made')::date,(p->>'expiry')::date,p->>'allergens') returning id into x;
insert into notifications(owner,body,item) select id,m.name||' posted '||(p->>'title'),x from profiles where role='Buyer' and alerts and (lower(city)=lower(m.city) or exists(select from favorites where owner=profiles.id and seller=u));
else
perform 1 from listings where id=i and owner=u and not removed for update;
if not found then raise exception 'Listing unavailable';end if;
if exists(select from orders where item=i and status in('Reserved','Ready')) then raise exception 'Finish open orders before editing';end if;
update listings set title=p->>'title',photos=pics,qty=q,price=(p->>'price')::int,original=(p->>'original')::int,starts=(p->>'starts')::timestamptz,deadline=d,made=(p->>'made')::date,expiry=(p->>'expiry')::date,allergens=p->>'allergens' where id=i and owner=u and not removed;
end if;
elsif op in ('pause','delete') and m.role='Seller' then
perform 1 from listings where id=i and owner=u and not removed for update;
if not found then raise exception 'Listing unavailable';end if;
if op='delete' and exists(select from orders where item=i and status in('Reserved','Ready')) then raise exception 'Finish open orders first';end if;
update listings set paused=case when op='pause' then not paused else true end,removed=op='delete' where id=i and owner=u and not removed;
elsif op='request' and m.role='NGO' and m.status='Verified' and d>now() then
insert into ngo_requests(owner,title,photos,qty,total,urgent,deadline) values(u,p->>'title',pics,q,q,(p->>'urgent')::boolean,d);
elsif op='pledge' and m.role='Seller' and m.status='Verified' and q>0 then
update ngo_requests set qty=qty-q where id=i and qty>=q and deadline>now() and not removed and exists(select from profiles where id=ngo_requests.owner and status='Verified') returning * into n;
if not found then raise exception 'Request closed or quantity changed';end if;
insert into request_fulfillments(item,seller,ngo,qty) values(i,u,n.owner,q) returning id into x;
insert into chats values(x,u,n.owner,n.title);
elsif op='receive' and m.role='NGO' and m.status='Verified' then
  update request_fulfillments set status='Received' where id=i and ngo=u and status='Pledged';
  if not found then raise exception 'Pledge unavailable';end if;
elsif dastarkhan_internal.team() then
case op
when 'announce' then insert into announcements(body) values(b);
when 'Verified','Rejected' then update profiles set status=op where id=i and role in('NGO','Seller') and status='Pending';
when 'warning' then
perform 1 from profiles where id=i and role='Seller' and status='Verified' for update;
if not found then raise exception 'Select a verified seller';end if;
if exists(select from penalties where owner=i and active and body='Expired food') then update profiles set status='Suspended' where id=i and role='Seller' and status='Verified';end if;
insert into penalties(owner,body) values(i,'Expired food');
when 'restore' then
update profiles set blocked=false,status=case when status='Suspended' then 'Verified' else status end where id=i;
update penalties set active=false where owner=i;
when 'resolve','remove' then
update reports set resolved=true where id=i and not resolved returning * into strict z;
if op='remove' then
case z.kind
when 'listings' then
  update listings set removed=true where id=z.item;
  update orders set status='Cancelled' where item=z.item and status in ('Reserved','Ready');
when 'ngo_requests' then update ngo_requests set removed=true where id=z.item;
when 'reviews' then update reviews set hidden=true where id=z.item;
when 'messages' then update messages set body='Removed by team' where id=z.item;
else raise exception 'Unknown content';end case;end if;
else raise exception 'Unknown action';end case;
else raise exception 'Action unavailable for this account';end if;
return 'OK';end$$;
revoke all on all functions in schema dastarkhan_internal from public, anon;
grant execute on all functions in schema dastarkhan_internal to authenticated;
create function public.act(op text,p jsonb) returns text language sql security invoker
set search_path='' as $$select dastarkhan_internal.act(op,p)$$;
create function public.reported() returns setof public.messages language sql security invoker
stable set search_path='' as $$select * from dastarkhan_internal.reported()$$;
revoke execute on function public.act(text,jsonb), public.reported() from public,anon;
grant execute on function public.act(text,jsonb), public.reported() to authenticated;

do $$declare t text;begin
foreach t in array array['rules','profiles','sellers','ngos','listings','orders','codes','ngo_requests','request_fulfillments','favorites','notifications','announcements','chats','messages','reviews','reports','penalties'] loop
execute format('alter table %I enable row level security',t);
execute format('revoke all on %I from anon,authenticated',t);
execute format('grant select on %I to authenticated',t);
if t in ('rules','profiles','listings','ngo_requests','reviews','announcements') then
execute format('grant select on %I to anon',t);
if t in ('rules','announcements') then execute format('create policy browse on %I for select using(true)',t);end if;
end if;
end loop;end$$;
revoke select on profiles from anon;
grant select(id,name,role,status,city) on profiles to anon;
alter table public.listings alter column qty set not null, alter column price set not null,
  alter column original set not null, alter column allergens set not null;
alter table public.ngo_requests alter column qty set not null, alter column total set not null;
alter table public.penalties add column order_id uuid references public.orders;
create index order_seller on public.orders(seller,created desc);
create index order_buyer on public.orders(buyer,created desc);
create index order_item on public.orders(item,status);
create index pledge_seller on public.request_fulfillments(seller);
create index pledge_recipient on public.request_fulfillments(ngo);
create index pledge_item on public.request_fulfillments(item);
create index chat_first on public.chats(a);
create index chat_second on public.chats(b);
create index chat_history on public.messages(chat,created);
create index bakery_alerts on public.notifications(owner,created desc);
create index review_subject on public.reviews(target);
create index listing_time on public.listings(deadline) where not removed;
create index request_time on public.ngo_requests(deadline) where not removed;
create index penalty_subject on public.penalties(owner) where active;
create index report_subject on public.reports(item) where not resolved;

-- Only publicly list verified organizations and food that can still be claimed.
-- Account holders can also see their own history and their counterparties.
create policy guest_bakeries on public.profiles for select using (role in ('Seller','NGO') and status='Verified');
create policy directory on public.profiles for select to authenticated using (
  (role in ('Seller','NGO') and status='Verified')
  or id=(select auth.uid()) or (select dastarkhan_internal.team())
  or exists(select 1 from public.orders o where profiles.id in (o.buyer,o.seller))
  or exists(select 1 from public.request_fulfillments f where profiles.id in (f.seller,f.ngo))
);
create policy browse on public.listings for select using (
  not paused and not removed and qty>0 and deadline>now()
  and expiry>=(now() at time zone 'Asia/Karachi')::date
  and exists(select 1 from public.profiles where id=listings.owner and status='Verified')
);
create policy history on public.listings for select to authenticated using (
  owner=(select auth.uid()) or (select dastarkhan_internal.team())
  or (not removed and exists(select 1 from public.orders where item=listings.id))
);
create policy browse on public.ngo_requests for select using (
  not removed and qty>0 and deadline>now() and
  exists(select 1 from public.profiles where id=ngo_requests.owner and status='Verified')
);
create policy history on public.ngo_requests for select to authenticated using (
  owner=(select auth.uid()) or (select dastarkhan_internal.team())
  or (not removed and exists(select 1 from public.request_fulfillments where item=ngo_requests.id))
);
alter table public.reviews add column hidden boolean not null default false;
create policy browse on public.reviews for select using (not hidden and exists(select 1 from public.profiles where id=reviews.target));
create policy own on public.orders for select to authenticated using (
  (select auth.uid()) in (buyer,seller) or (select dastarkhan_internal.team())
);
create policy own on public.codes for select to authenticated using ((select auth.uid())=buyer);
create policy own on public.favorites for select to authenticated using ((select auth.uid())=owner);
create policy own on public.notifications for select to authenticated using ((select auth.uid())=owner);
create policy own on public.reports for select to authenticated using (
  (select auth.uid())=owner or (select dastarkhan_internal.team())
);
create policy own on public.penalties for select to authenticated using (
  (select auth.uid())=owner or (select dastarkhan_internal.team())
);
create policy own on public.chats for select to authenticated using ((select auth.uid()) in (a,b));
create policy own on public.messages for select to authenticated using (exists(select 1 from public.chats where id=messages.chat));
create policy own on public.request_fulfillments for select to authenticated using (
  (select auth.uid()) in (ngo,seller) or (select dastarkhan_internal.team())
);
create policy own on public.sellers for select to authenticated using (
  id=(select auth.uid()) or (select dastarkhan_internal.team())
  or exists(select 1 from public.orders where buyer=(select auth.uid()) and seller=sellers.id)
  or exists(select 1 from public.request_fulfillments where ngo=(select auth.uid()) and seller=sellers.id)
);
create policy own on public.ngos for select to authenticated using (
  id=(select auth.uid()) or (select dastarkhan_internal.team())
  or exists(select 1 from public.request_fulfillments where seller=(select auth.uid()) and ngo=ngos.id)
);
create policy see_proof on storage.objects for select to authenticated using (
  bucket_id='proofs' and ((select dastarkhan_internal.team()) or split_part(name,'/',1)=(select auth.uid())::text)
);
create policy send_files on storage.objects for insert to authenticated with check (
  split_part(name,'/',1)=(select auth.uid())::text and
  ((bucket_id='proofs' and not exists(select 1 from public.profiles where id=(select auth.uid())))
  or (bucket_id='food' and exists(select 1 from public.profiles where id=(select auth.uid()) and status='Verified' and role in ('Seller','NGO'))))
);

-- The app makes one request for the feed and signed-in account instead of
-- querying every table separately. Each SELECT still runs through RLS.
create function public.market_snapshot() returns jsonb
language plpgsql stable security invoker set search_path=pg_catalog, public, pg_temp as $$
declare
  result jsonb;
  t text;
  rows_json jsonb;
begin
  select jsonb_build_object(
    'profiles', coalesce((select jsonb_agg(x) from (select id,name,role,status,city from public.profiles) x),'[]'),
    'listings', coalesce((select jsonb_agg(l) from public.listings l),'[]'),
    'ngo_requests', coalesce((select jsonb_agg(n) from public.ngo_requests n),'[]'),
    'reviews', coalesce((select jsonb_agg(r) from public.reviews r),'[]'),
    'announcements', coalesce((select jsonb_agg(a order by created desc) from public.announcements a),'[]'),
    'rules', (select to_jsonb(r) from public.rules r limit 1)
  ) into result;
  if auth.uid() is null then return result; end if;
  result := result || jsonb_build_object('profiles',coalesce((
    select jsonb_agg(jsonb_build_object('id',id,'name',name,'role',role,'status',status,'city',city)
      || case when id=auth.uid() or (select dastarkhan_internal.team()) then jsonb_build_object('blocked',blocked,'alerts',alerts) else '{}'::jsonb end)
    from public.profiles
  ),'[]'));
  foreach t in array array['orders','codes','sellers','ngos','favorites','notifications','request_fulfillments','chats','penalties','reports'] loop
    execute format('select coalesce(jsonb_agg(x),''[]''::jsonb) from public.%I x',t) into rows_json;
    result := result || jsonb_build_object(t,rows_json);
  end loop;
  if dastarkhan_internal.team() then
    result := result || jsonb_build_object('messages',coalesce((select jsonb_agg(x) from public.reported() x),'[]'));
  end if;
  return result;
end $$;
revoke all on function public.market_snapshot() from public;
grant execute on function public.market_snapshot() to anon,authenticated;

commit;
