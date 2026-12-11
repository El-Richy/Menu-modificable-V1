-- Menú modificable: esquema, RLS, realtime y storage.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

-- ---------- Tablas ----------
create table public.categories (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 60),
  sort_order integer not null default 0,
  is_example boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.dishes (
  id bigint generated always as identity primary key,
  category_id bigint references public.categories (id) on delete set null,
  name text not null check (char_length(name) between 1 and 80),
  description text not null default '' check (char_length(description) <= 300),
  price integer not null default 0 check (price >= 0),
  image_url text,
  sort_order integer not null default 0,
  is_available boolean not null default false,
  is_special boolean not null default false,
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index dishes_category_id_idx on public.dishes (category_id);
create index dishes_available_idx on public.dishes (sort_order) where is_available;

create table public.settings (
  id smallint primary key default 1 check (id = 1),
  restaurant_name text not null default 'Mi Restaurante' check (char_length(restaurant_name) between 1 and 60),
  tagline text not null default '' check (char_length(tagline) <= 120),
  logo_url text,
  whatsapp_number text not null default '' check (whatsapp_number ~ '^[0-9]{0,15}$'),
  opening_hours text not null default '' check (char_length(opening_hours) <= 200),
  notes text not null default '' check (char_length(notes) <= 300),
  admin_claimed boolean not null default false,
  menu_updated_at timestamptz not null default now()
);
insert into public.settings (id) values (1);

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------- Funciones privadas ----------
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;

create or replace function private.admins_empty()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.admins);
$$;

revoke all on function private.is_admin() from public;
revoke all on function private.admins_empty() from public;
grant execute on function private.is_admin() to anon, authenticated;
grant execute on function private.admins_empty() to authenticated;

-- Marca settings.admin_claimed cuando alguien reclama el admin.
create or replace function private.on_admin_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.settings
     set admin_claimed = exists (select 1 from public.admins)
   where id = 1;
  return null;
end;
$$;
revoke all on function private.on_admin_change() from public;

create trigger admins_claimed_flag
after insert or delete on public.admins
for each statement execute function private.on_admin_change();

-- Toca settings.menu_updated_at para que el menú público se refresque en vivo
-- (también cuando un plato se oculta y deja de ser visible para anon).
create or replace function private.touch_menu()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.settings set menu_updated_at = now() where id = 1;
  return null;
end;
$$;
revoke all on function private.touch_menu() from public;

create trigger dishes_touch_menu
after insert or update or delete on public.dishes
for each statement execute function private.touch_menu();

create trigger categories_touch_menu
after insert or update or delete on public.categories
for each statement execute function private.touch_menu();

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
revoke all on function private.set_updated_at() from public;

create trigger dishes_set_updated_at
before update on public.dishes
for each row execute function private.set_updated_at();

-- ---------- RLS ----------
alter table public.categories enable row level security;
alter table public.dishes enable row level security;
alter table public.settings enable row level security;
alter table public.admins enable row level security;

grant select on public.categories, public.dishes, public.settings to anon, authenticated;
grant insert, update, delete on public.categories, public.dishes to authenticated;
grant update on public.settings to authenticated;
grant select, insert on public.admins to authenticated;

-- categories
create policy "categorias visibles para todos" on public.categories
  for select to anon, authenticated using (true);
create policy "admin crea categorias" on public.categories
  for insert to authenticated with check ((select private.is_admin()));
create policy "admin edita categorias" on public.categories
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin borra categorias" on public.categories
  for delete to authenticated using ((select private.is_admin()));

-- dishes: el público solo ve lo disponible hoy; el admin ve todo.
create policy "platos disponibles o admin" on public.dishes
  for select to anon, authenticated using (is_available or (select private.is_admin()));
create policy "admin crea platos" on public.dishes
  for insert to authenticated with check ((select private.is_admin()));
create policy "admin edita platos" on public.dishes
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin borra platos" on public.dishes
  for delete to authenticated using ((select private.is_admin()));

-- settings
create policy "ajustes visibles para todos" on public.settings
  for select to anon, authenticated using (true);
create policy "admin edita ajustes" on public.settings
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

-- admins: cada quien ve su propia fila; el primer usuario puede reclamar el admin.
create policy "ver mi fila de admin" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));
create policy "primer usuario reclama admin" on public.admins
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.admins_empty()));

-- ---------- Realtime ----------
alter publication supabase_realtime add table public.settings;

-- ---------- Storage (fotos de platos y logo) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-images', 'menu-images', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif','image/avif'])
on conflict (id) do nothing;

create policy "admin lee imagenes del menu" on storage.objects
  for select to authenticated using (bucket_id = 'menu-images' and (select private.is_admin()));
create policy "admin sube imagenes del menu" on storage.objects
  for insert to authenticated with check (bucket_id = 'menu-images' and (select private.is_admin()));
create policy "admin actualiza imagenes del menu" on storage.objects
  for update to authenticated using (bucket_id = 'menu-images' and (select private.is_admin()))
  with check (bucket_id = 'menu-images' and (select private.is_admin()));
create policy "admin borra imagenes del menu" on storage.objects
  for delete to authenticated using (bucket_id = 'menu-images' and (select private.is_admin()));
