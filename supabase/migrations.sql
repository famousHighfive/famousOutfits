-- =============================================================================
-- FamousOutfits — Schéma de production Supabase / PostgreSQL (unique & idempotent)
-- Réécrit proprement pour la v3 (pré-prod). Exécuter dans SQL Editor Supabase.
-- =============================================================================

create extension if not exists pgcrypto;

-- Utilitaire interne : génère une référence courte lisible (ex. FO-7K3M9Q)
create or replace function public.gen_outfit_ref()
returns text
language sql
volatile
as $$
  select 'FO-' || upper(substr(replace(encode(gen_random_bytes(5), 'hex'), '0', '9'), 1, 6));
$$;

-- -----------------------------------------------------------------------------
-- 1. Administratrice (admin) & Super Admin (super_admin)
-- -----------------------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role in ('admin', 'super_admin')),
  created_at timestamptz not null default now()
);

-- Migration sûre si l'ancienne version (avec singleton) existait déjà
alter table public.admins add column if not exists role text not null default 'admin';
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'admins' and column_name = 'singleton'
  ) then
    alter table public.admins drop constraint if exists admins_pkey;
    alter table public.admins drop column if exists singleton;
    alter table public.admins add primary key (user_id);
  end if;
  if not exists (
    select 1 from pg_constraint where conname = 'admins_role_check'
  ) then
    alter table public.admins add constraint admins_role_check check (role in ('admin', 'super_admin'));
  end if;
end $$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.admins where user_id = auth.uid() and role in ('admin', 'super_admin')
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.admins where user_id = auth.uid() and role = 'super_admin'
  );
$$;

-- -----------------------------------------------------------------------------
-- 2. Catégories de la collection
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  nom text not null unique check (char_length(btrim(nom)) > 0),
  ordre integer not null default 0,
  created_at timestamptz not null default now()
);

-- Aucune donnée de catégorie pré-insérée : l’administratrice crée ses propres catégories.

-- -----------------------------------------------------------------------------
-- 3. Collection (tenues & variantes de tissu / motif, max 5 images)
-- -----------------------------------------------------------------------------
create table if not exists public.outfits (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default public.gen_outfit_ref(),
  nom text not null check (char_length(btrim(nom)) > 0),
  categorie text not null default 'Tenues',
  description text not null default '',
  prix numeric(12, 2) check (prix is null or prix >= 0),
  devise text not null default 'FCFA',
  tailles jsonb not null default '[]'::jsonb check (jsonb_typeof(tailles) = 'array'),
  photo_couverture text not null default '',
  video_url text not null default '' check (video_url = '' or video_url ~* '^https?://'),
  ordre integer not null default 0,
  publie boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.outfits
  add column if not exists reference text;
update public.outfits
  set reference = public.gen_outfit_ref()
  where reference is null or btrim(reference) = '';
alter table public.outfits
  alter column reference set default public.gen_outfit_ref();
alter table public.outfits
  alter column reference set not null;
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'outfits_reference_key'
  ) then
    alter table public.outfits add constraint outfits_reference_key unique (reference);
  end if;
end $$;
alter table public.outfits
  add column if not exists video_url text not null default '';

create index if not exists idx_outfits_publie_ordre
  on public.outfits (publie, ordre);

create table if not exists public.outfit_variants (
  id uuid primary key default gen_random_uuid(),
  outfit_id uuid not null references public.outfits(id) on delete cascade,
  nom text not null check (char_length(btrim(nom)) > 0),
  code_hex text check (code_hex is null or code_hex ~ '^#[0-9A-Fa-f]{6}$'),
  photo text not null check (char_length(btrim(photo)) > 0),
  ordre integer not null default 0,
  publie boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_outfit_variants_outfit_ordre
  on public.outfit_variants (outfit_id, ordre);

-- -----------------------------------------------------------------------------
-- 4. Réalisations clients (carrousel max 5 photos + inspiration + note cliente)
-- -----------------------------------------------------------------------------
create table if not exists public.creations (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (char_length(btrim(titre)) > 0),
  tissu text not null default '',
  description text not null default '',
  photo_path text not null default '',
  photos jsonb not null default '[]'::jsonb check (jsonb_typeof(photos) = 'array'),
  video_url text not null default '' check (video_url = '' or video_url ~* '^https?://'),
  prenom_affiche text,
  client_promo text not null default '',
  client_note text not null default '',
  date_accord date,
  date_creation date not null default current_date,
  publie boolean not null default false,
  created_at timestamptz not null default now()
);

-- Suppression sécurisée d'anciennes contraintes sur creations (évite les erreurs "violates constraint")
do $$
declare
  c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.creations'::regclass
      and contype = 'c'
      and conname not in ('creations_titre_check', 'creations_photos_check')
  loop
    execute format('alter table public.creations drop constraint if exists %I', c.conname);
  end loop;
end $$;

alter table public.creations alter column tissu drop not null;
alter table public.creations alter column tissu set default '';
alter table public.creations alter column description set default '';
alter table public.creations alter column photo_path drop not null;
alter table public.creations alter column photo_path set default '';
alter table public.creations alter column date_accord drop not null;
alter table public.creations add column if not exists photos jsonb not null default '[]'::jsonb;
alter table public.creations add column if not exists video_url text not null default '';
alter table public.creations add column if not exists client_promo text not null default '';
alter table public.creations add column if not exists client_note text not null default '';
alter table public.creations add constraint creations_video_url_check
  check (video_url = '' or video_url ~* '^https?://');

create index if not exists idx_creations_publie_date
  on public.creations (publie, date_creation desc);

-- -----------------------------------------------------------------------------
-- 5. Vidéos (tutos, coulisses — lien externe ou upload direct)
-- -----------------------------------------------------------------------------
create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  titre text not null check (char_length(btrim(titre)) > 0),
  description text not null default '',
  url_externe text not null check (url_externe ~* '^https?://'),
  cover_url text not null default '' check (cover_url = '' or cover_url ~* '^https?://'),
  ordre integer not null default 0,
  publie boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.videos
  add column if not exists ordre integer not null default 0;

create index if not exists idx_videos_publie_ordre
  on public.videos (publie, ordre, created_at desc);

-- -----------------------------------------------------------------------------
-- 6. Formats réutilisables, tickets privés & mesures
-- -----------------------------------------------------------------------------
create table if not exists public.measurement_formats (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) > 0),
  garment text not null default 'haut' check (
    garment in ('haut', 'robe', 'jupe', 'pantalon', 'accessoire', 'autre')
  ),
  fields jsonb not null default '[]'::jsonb check (jsonb_typeof(fields) = 'array'),
  custom boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.measure_tickets (
  id uuid primary key default gen_random_uuid(),
  jeton text not null unique default encode(gen_random_bytes(16), 'hex'),
  client text not null check (char_length(btrim(client)) > 0),
  contact text not null check (char_length(btrim(contact)) > 0),
  sexe text not null default 'Non précisé',
  type_vetement text not null check (
    type_vetement in ('haut', 'robe', 'jupe', 'pantalon', 'accessoire', 'autre')
  ),
  format_id uuid references public.measurement_formats(id) on delete set null,
  format_name text not null default 'Mesures personnalisées',
  fields jsonb not null default '[]'::jsonb check (jsonb_typeof(fields) = 'array'),
  statut text not null default 'cree' check (statut in ('cree', 'rempli', 'verifie')),
  expiration timestamptz not null default (now() + interval '14 days'),
  date_envoi timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_measure_tickets_statut_created
  on public.measure_tickets (statut, created_at desc);

create table if not exists public.measurements (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null unique references public.measure_tickets(id) on delete cascade,
  declarees jsonb not null default '{}'::jsonb check (jsonb_typeof(declarees) = 'object'),
  reelles jsonb not null default '{}'::jsonb check (jsonb_typeof(reelles) = 'object'),
  date_envoi timestamptz,
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 7. Réglages publics, parcours À propos & configuration d'Agossi
-- -----------------------------------------------------------------------------
create table if not exists public.settings (
  id boolean primary key default true check (id),
  phone text not null default '',
  whatsapp text not null default '',
  email text not null default '',
  facebook text not null default '' check (facebook = '' or facebook ~* '^https?://'),
  instagram text not null default '' check (instagram = '' or instagram ~* '^https?://'),
  tiktok text not null default '' check (tiktok = '' or tiktok ~* '^https?://'),
  youtube text not null default '' check (youtube = '' or youtube ~* '^https?://'),
  a_propos text not null default '',
  pro_journey text not null default '',
  social_journey text not null default '',
  assistant_enabled boolean not null default true,
  assistant_welcome text not null default 'Bonjour ! Je suis Agossi, l’assistante de Mechide chez FamousOutfits. Dis-moi ce que tu cherches ou si tu veux prendre tes mesures !',
  assistant_extra_info text not null default '',
  assistant_restrictions text not null default ''
);

alter table public.settings add column if not exists phone text not null default '';
alter table public.settings add column if not exists email text not null default '';
alter table public.settings add column if not exists facebook text not null default '';
alter table public.settings add column if not exists pro_journey text not null default '';
alter table public.settings add column if not exists social_journey text not null default '';
alter table public.settings add column if not exists assistant_extra_info text not null default '';
alter table public.settings add column if not exists assistant_restrictions text not null default '';

insert into public.settings (id) values (true) on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- 8. Limitation de débit pour l'Edge Function Agossi (IP hashée uniquement)
-- -----------------------------------------------------------------------------
create table if not exists public.assistant_rate_limits (
  client_hash text primary key,
  window_start timestamptz not null default now(),
  request_count integer not null default 0
);

create or replace function public.check_assistant_rate_limit(
  p_client_hash text,
  p_max_requests integer default 20,
  p_window_seconds integer default 300
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_now timestamptz := now();
  v_count integer;
begin
  if p_client_hash is null or char_length(p_client_hash) < 8 then
    return false;
  end if;

  insert into public.assistant_rate_limits (client_hash, window_start, request_count)
  values (p_client_hash, v_now, 1)
  on conflict (client_hash) do update set
    window_start = case
      when public.assistant_rate_limits.window_start + make_interval(secs => p_window_seconds) <= v_now
        then v_now
      else public.assistant_rate_limits.window_start
    end,
    request_count = case
      when public.assistant_rate_limits.window_start + make_interval(secs => p_window_seconds) <= v_now
        then 1
      else public.assistant_rate_limits.request_count + 1
    end
  returning request_count into v_count;

  delete from public.assistant_rate_limits
  where window_start < v_now - interval '1 day';

  return v_count <= p_max_requests;
end;
$$;

-- -----------------------------------------------------------------------------
-- 9. Carnet de clientes & mesures libres
-- -----------------------------------------------------------------------------
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (char_length(btrim(nom)) > 0),
  contact text not null default '',
  sexe text not null default 'Femme',
  notes text not null default '',
  measurements jsonb not null default '[]'::jsonb check (jsonb_typeof(measurements) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_clients_nom on public.clients (nom);

-- -----------------------------------------------------------------------------
-- 10. Statistiques de visites anonymes (Super Admin uniquement)
-- Aucune IP ni donnée personnelle n'est enregistrée.
-- -----------------------------------------------------------------------------
create table if not exists public.page_visits (
  id bigint generated always as identity primary key,
  path text not null check (char_length(path) <= 120),
  device text not null default 'mobile' check (device in ('mobile', 'desktop')),
  visited_at timestamptz not null default now()
);

create index if not exists idx_page_visits_visited_at on public.page_visits (visited_at desc);
create index if not exists idx_page_visits_path on public.page_visits (path);

create or replace function public.track_visit(p_path text, p_device text default 'mobile')
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_path text := left(coalesce(nullif(btrim(p_path), ''), '/'), 120);
  v_device text := case when p_device = 'desktop' then 'desktop' else 'mobile' end;
begin
  if v_path like '/admin%' or v_path like '/super-admin%' or v_path like '/mesure%' then
    return;
  end if;
  insert into public.page_visits (path, device) values (v_path, v_device);
end;
$$;

create or replace function public.get_super_admin_stats()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_result jsonb;
begin
  if not public.is_super_admin() then
    raise exception 'Accès réservé au super administrateur';
  end if;

  select jsonb_build_object(
    'totalVisits', (select count(*) from public.page_visits),
    'todayVisits', (select count(*) from public.page_visits where visited_at >= date_trunc('day', now())),
    'weekVisits', (select count(*) from public.page_visits where visited_at >= now() - interval '7 days'),
    'mobileVisits', (select count(*) from public.page_visits where device = 'mobile'),
    'desktopVisits', (select count(*) from public.page_visits where device = 'desktop'),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('day', to_char(d.day, 'DD/MM'), 'count', coalesce(v.cnt, 0)) order by d.day)
      from generate_series(date_trunc('day', now()) - interval '6 days', date_trunc('day', now()), interval '1 day') as d(day)
      left join (
        select date_trunc('day', visited_at) as day, count(*) as cnt
        from public.page_visits
        where visited_at >= date_trunc('day', now()) - interval '6 days'
        group by 1
      ) v on v.day = d.day
    ), '[]'::jsonb),
    'topPages', coalesce((
      select jsonb_agg(jsonb_build_object('path', t.path, 'count', t.cnt) order by t.cnt desc)
      from (
        select path, count(*) as cnt
        from public.page_visits
        group by path
        order by cnt desc
        limit 8
      ) t
    ), '[]'::jsonb),
    'counts', jsonb_build_object(
      'categories', (select count(*) from public.categories),
      'outfitsTotal', (select count(*) from public.outfits),
      'outfitsPublished', (select count(*) from public.outfits where publie = true),
      'creationsTotal', (select count(*) from public.creations),
      'creationsPublished', (select count(*) from public.creations where publie = true),
      'videosTotal', (select count(*) from public.videos),
      'videosPublished', (select count(*) from public.videos where publie = true),
      'formats', (select count(*) from public.measurement_formats),
      'clients', (select count(*) from public.clients),
      'ticketsPending', (select count(*) from public.measure_tickets where statut = 'cree'),
      'ticketsReceived', (select count(*) from public.measure_tickets where statut = 'rempli'),
      'ticketsVerified', (select count(*) from public.measure_tickets where statut = 'verifie')
    )
  ) into v_result;

  return v_result;
end;
$$;

-- -----------------------------------------------------------------------------
-- 11. Row Level Security (RLS) sur TOUTES les tables
-- -----------------------------------------------------------------------------
alter table public.admins enable row level security;
alter table public.categories enable row level security;
alter table public.outfits enable row level security;
alter table public.outfit_variants enable row level security;
alter table public.creations enable row level security;
alter table public.videos enable row level security;
alter table public.measurement_formats enable row level security;
alter table public.measure_tickets enable row level security;
alter table public.measurements enable row level security;
alter table public.clients enable row level security;
alter table public.page_visits enable row level security;
alter table public.settings enable row level security;
alter table public.assistant_rate_limits enable row level security;

drop policy if exists "admins_own_read" on public.admins;
drop policy if exists "categories_public_read" on public.categories;
drop policy if exists "categories_admin_all" on public.categories;
drop policy if exists "outfits_public_read" on public.outfits;
drop policy if exists "outfits_admin_all" on public.outfits;
drop policy if exists "outfit_variants_public_read" on public.outfit_variants;
drop policy if exists "outfit_variants_admin_all" on public.outfit_variants;
drop policy if exists "creations_public_read" on public.creations;
drop policy if exists "creations_admin_all" on public.creations;
drop policy if exists "videos_public_read" on public.videos;
drop policy if exists "videos_admin_all" on public.videos;
drop policy if exists "settings_public_read" on public.settings;
drop policy if exists "settings_admin_all" on public.settings;
drop policy if exists "measurement_formats_admin_all" on public.measurement_formats;
drop policy if exists "tickets_admin_all" on public.measure_tickets;
drop policy if exists "measurements_admin_all" on public.measurements;
drop policy if exists "clients_admin_all" on public.clients;
drop policy if exists "page_visits_super_admin_read" on public.page_visits;

create policy "categories_public_read" on public.categories
  for select to anon, authenticated
  using (true);

create policy "outfits_public_read" on public.outfits
  for select to anon, authenticated
  using (publie = true);

create policy "outfit_variants_public_read" on public.outfit_variants
  for select to anon, authenticated
  using (
    publie = true and exists (
      select 1 from public.outfits o
      where o.id = outfit_id and o.publie = true
    )
  );

create policy "creations_public_read" on public.creations
  for select to anon, authenticated
  using (publie = true);

create policy "videos_public_read" on public.videos
  for select to anon, authenticated
  using (publie = true);

create policy "settings_public_read" on public.settings
  for select to anon, authenticated
  using (true);

create policy "admins_own_read" on public.admins
  for select to authenticated
  using (auth.uid() = user_id);

create policy "categories_admin_all" on public.categories
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "outfits_admin_all" on public.outfits
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "outfit_variants_admin_all" on public.outfit_variants
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "creations_admin_all" on public.creations
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "videos_admin_all" on public.videos
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "settings_admin_all" on public.settings
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "measurement_formats_admin_all" on public.measurement_formats
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "tickets_admin_all" on public.measure_tickets
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "measurements_admin_all" on public.measurements
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "clients_admin_all" on public.clients
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "page_visits_super_admin_read" on public.page_visits
  for select to authenticated
  using (public.is_super_admin());

revoke all on public.admins, public.measurement_formats, public.measure_tickets, public.measurements, public.clients, public.page_visits, public.assistant_rate_limits from anon;
revoke all on public.assistant_rate_limits from authenticated;
grant select on public.admins to authenticated;
grant select on public.page_visits to authenticated;
grant select on public.categories, public.outfits, public.outfit_variants, public.creations, public.videos, public.settings to anon, authenticated;
grant insert, update, delete on public.categories, public.outfits, public.outfit_variants, public.creations, public.videos, public.settings to authenticated;
grant select, insert, update, delete on public.measurement_formats, public.measure_tickets, public.measurements, public.clients to authenticated;

-- -----------------------------------------------------------------------------
-- 10. RPC sécurisées (formulaire client privé par jeton 128 bits)
-- -----------------------------------------------------------------------------
create or replace function public.get_ticket(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  t record;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{32}$' then
    return null;
  end if;

  select client, sexe, type_vetement, format_name, fields, expiration
  into t
  from public.measure_tickets
  where jeton = p_token
    and statut = 'cree'
    and expiration > now();

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'client', t.client,
    'sexe', t.sexe,
    'garment', t.type_vetement,
    'formatName', t.format_name,
    'fields', t.fields,
    'expiresAt', t.expiration
  );
end;
$$;

create or replace function public.submit_measurements(p_token text, p_values jsonb)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  t record;
  v_allowed_keys text[];
  v_key text;
  v_raw text;
  v_num numeric;
  v_clean jsonb := '{}'::jsonb;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{32}$' then
    return false;
  end if;

  if p_values is null or jsonb_typeof(p_values) <> 'object' then
    raise exception 'Valeurs de mesures invalides';
  end if;

  if pg_column_size(p_values) > 8192 then
    raise exception 'Charge utile de mesures trop volumineuse';
  end if;

  select * into t
  from public.measure_tickets
  where jeton = p_token
    and statut = 'cree'
    and expiration > now()
  for update;

  if not found then
    return false;
  end if;

  select coalesce(array_agg(elem->>'id'), array[]::text[])
  into v_allowed_keys
  from jsonb_array_elements(t.fields) as elem;

  for v_key, v_raw in select key, value from jsonb_each_text(p_values)
  loop
    if not (v_key = any(v_allowed_keys)) then
      raise exception 'Champ de mesure non autorisé : %', v_key;
    end if;

    v_raw := replace(btrim(v_raw), ',', '.');
    if v_raw !~ '^\d+(\.\d{1,2})?$' then
      raise exception 'Valeur numérique invalide pour %', v_key;
    end if;

    v_num := v_raw::numeric;
    if v_num <= 0 or v_num > 400 then
      raise exception 'Mesure hors limites (0 à 400 cm) pour %', v_key;
    end if;

    v_clean := v_clean || jsonb_build_object(v_key, v_raw);
  end loop;

  if v_clean = '{}'::jsonb then
    raise exception 'Aucune mesure renseignée';
  end if;

  insert into public.measurements (ticket_id, declarees, date_envoi)
  values (t.id, v_clean, now())
  on conflict (ticket_id) do update
    set declarees = excluded.declarees,
        date_envoi = now(),
        updated_at = now();

  update public.measure_tickets
  set statut = 'rempli', date_envoi = now()
  where id = t.id;

  return true;
end;
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

revoke all on function public.is_super_admin() from public;
grant execute on function public.is_super_admin() to authenticated;

revoke all on function public.track_visit(text, text) from public;
grant execute on function public.track_visit(text, text) to anon, authenticated;

revoke all on function public.get_super_admin_stats() from public;
grant execute on function public.get_super_admin_stats() to authenticated;

revoke all on function public.get_ticket(text) from public;
grant execute on function public.get_ticket(text) to anon, authenticated;

revoke all on function public.submit_measurements(text, jsonb) from public;
grant execute on function public.submit_measurements(text, jsonb) to anon, authenticated;

revoke all on function public.check_assistant_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_assistant_rate_limit(text, integer, integer) to service_role;

-- -----------------------------------------------------------------------------
-- 11. Stockage (Storage) — 2 buckets distincts (images + courtes vidéos)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'outfits',
  'outfits',
  true,
  20971520,
  array['image/webp', 'image/jpeg', 'image/png', 'video/mp4', 'video/webm', 'video/quicktime']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 20971520,
  allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png', 'video/mp4', 'video/webm', 'video/quicktime'];

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'realisation-photos',
  'realisation-photos',
  true,
  20971520,
  array['image/webp', 'image/jpeg', 'image/png', 'video/mp4', 'video/webm', 'video/quicktime']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 20971520,
  allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png', 'video/mp4', 'video/webm', 'video/quicktime'];

drop policy if exists "outfits_storage_public_read" on storage.objects;
drop policy if exists "outfits_storage_admin_insert" on storage.objects;
drop policy if exists "outfits_storage_admin_update" on storage.objects;
drop policy if exists "outfits_storage_admin_delete" on storage.objects;
drop policy if exists "realisations_storage_read" on storage.objects;
drop policy if exists "realisations_storage_admin_insert" on storage.objects;
drop policy if exists "realisations_storage_admin_update" on storage.objects;
drop policy if exists "realisations_storage_admin_delete" on storage.objects;

create policy "outfits_storage_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'outfits');

create policy "outfits_storage_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'outfits' and public.is_admin());

create policy "outfits_storage_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'outfits' and public.is_admin())
  with check (bucket_id = 'outfits' and public.is_admin());

create policy "outfits_storage_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'outfits' and public.is_admin());

create policy "realisations_storage_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'realisation-photos');

create policy "realisations_storage_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'realisation-photos' and public.is_admin());

create policy "realisations_storage_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'realisation-photos' and public.is_admin())
  with check (bucket_id = 'realisation-photos' and public.is_admin());

create policy "realisations_storage_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'realisation-photos' and public.is_admin());

-- -----------------------------------------------------------------------------
-- 12. Formats de mesures
-- Aucune donnée hardcodée : l’administratrice crée ses propres formats dans /admin.
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- 13. Journal d’audit en lecture seule (Admin & Super Admin)
-- Aucune policy UPDATE ni DELETE : les entrées ne sont pas modifiables.
-- -----------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text not null default '',
  actor_role text not null default '',
  action text not null check (char_length(btrim(action)) > 0),
  target_type text not null default '',
  target_label text not null default '',
  details jsonb not null default '{}'::jsonb
);

create index if not exists idx_audit_logs_created_at on public.audit_logs (created_at desc);
create index if not exists idx_audit_logs_action on public.audit_logs (action);

alter table public.audit_logs enable row level security;

drop policy if exists "audit_logs_admin_read" on public.audit_logs;
create policy "audit_logs_admin_read" on public.audit_logs
  for select to authenticated
  using (public.is_admin());

revoke all on public.audit_logs from anon, authenticated;
grant select on public.audit_logs to authenticated;

create or replace function public.log_audit_event(
  p_action text,
  p_target_type text default '',
  p_target_label text default '',
  p_details jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_email text := '';
  v_role text := '';
begin
  if v_uid is null or not public.is_admin() then
    raise exception 'Non autorisé';
  end if;

  select coalesce(u.email, '') into v_email from auth.users u where u.id = v_uid;
  select coalesce(a.role, 'admin') into v_role from public.admins a where a.user_id = v_uid;

  insert into public.audit_logs (actor_id, actor_email, actor_role, action, target_type, target_label, details)
  values (
    v_uid,
    coalesce(v_email, ''),
    coalesce(v_role, 'admin'),
    left(btrim(p_action), 80),
    left(coalesce(p_target_type, ''), 60),
    left(coalesce(p_target_label, ''), 160),
    coalesce(p_details, '{}'::jsonb)
  );
end;
$$;

grant execute on function public.log_audit_event(text, text, text, jsonb) to authenticated;

-- -----------------------------------------------------------------------------
-- 14. Code PIN à 6 chiffres pour /admin et /super-admin (hashé bcrypt)
-- Verrouillage automatique de 15 minutes après 3 tentatives erronées + alerte audit.
-- -----------------------------------------------------------------------------
create extension if not exists pgcrypto;

create table if not exists public.admin_pins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pin_hash text not null,
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.admin_pins enable row level security;
-- Aucune policy directe : tout passe par les RPC SECURITY DEFINER ci-dessous.
revoke all on public.admin_pins from anon, authenticated;

create or replace function public.has_admin_pin()
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    return false;
  end if;
  return exists (select 1 from public.admin_pins where user_id = auth.uid());
end;
$$;

create or replace function public.set_admin_pin(p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_email text := '';
  v_role text := '';
begin
  if v_uid is null or not public.is_admin() then
    return jsonb_build_object('ok', false, 'error', 'Accès non autorisé.');
  end if;

  if p_pin is null or p_pin !~ '^[0-9]{6}$' then
    return jsonb_build_object('ok', false, 'error', 'Le code PIN doit contenir exactement 6 chiffres.');
  end if;

  if exists (select 1 from public.admin_pins where user_id = v_uid) then
    return jsonb_build_object('ok', false, 'error', 'Un code PIN existe déjà. Utilisez la modification dans Réglages.');
  end if;

  insert into public.admin_pins (user_id, pin_hash, failed_attempts, locked_until, updated_at)
  values (v_uid, crypt(p_pin, gen_salt('bf')), 0, null, now());

  select coalesce(u.email, '') into v_email from auth.users u where u.id = v_uid;
  select coalesce(a.role, 'admin') into v_role from public.admins a where a.user_id = v_uid;
  insert into public.audit_logs (actor_id, actor_email, actor_role, action, target_type, target_label, details)
  values (v_uid, v_email, v_role, 'pin_setup', 'securite', 'Code PIN configuré', '{}'::jsonb);

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.verify_admin_pin(p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.admin_pins%rowtype;
  v_email text := '';
  v_role text := '';
  v_attempts integer;
  v_locked_until timestamptz;
begin
  if v_uid is null or not public.is_admin() then
    return jsonb_build_object('ok', false, 'error', 'Accès non autorisé.');
  end if;

  select * into v_row from public.admin_pins where user_id = v_uid for update;
  if not found then
    return jsonb_build_object('ok', false, 'needsSetup', true, 'error', 'Aucun code PIN configuré.');
  end if;

  select coalesce(u.email, '') into v_email from auth.users u where u.id = v_uid;
  select coalesce(a.role, 'admin') into v_role from public.admins a where a.user_id = v_uid;

  if v_row.locked_until is not null and v_row.locked_until > now() then
    return jsonb_build_object(
      'ok', false,
      'locked', true,
      'lockedUntil', v_row.locked_until,
      'remainingAttempts', 0,
      'error', 'Trop de tentatives. Réessayez plus tard.'
    );
  end if;

  if p_pin is not null and p_pin ~ '^[0-9]{6}$' and v_row.pin_hash = crypt(p_pin, v_row.pin_hash) then
    update public.admin_pins
    set failed_attempts = 0, locked_until = null
    where user_id = v_uid;

    insert into public.audit_logs (actor_id, actor_email, actor_role, action, target_type, target_label, details)
    values (v_uid, v_email, v_role, 'pin_verified', 'securite', 'Accès PIN validé', '{}'::jsonb);

    return jsonb_build_object('ok', true, 'locked', false, 'remainingAttempts', 3);
  end if;

  v_attempts := case when v_row.locked_until is not null and v_row.locked_until <= now() then 1 else v_row.failed_attempts + 1 end;

  if v_attempts >= 3 then
    v_locked_until := now() + interval '15 minutes';
    update public.admin_pins
    set failed_attempts = 0, locked_until = v_locked_until
    where user_id = v_uid;

    insert into public.audit_logs (actor_id, actor_email, actor_role, action, target_type, target_label, details)
    values (
      v_uid, v_email, v_role, 'pin_locked', 'securite',
      'ALERTE : 3 mauvais codes PIN — accès bloqué 15 min',
      jsonb_build_object('lockedUntil', v_locked_until)
    );

    return jsonb_build_object(
      'ok', false,
      'locked', true,
      'lockedUntil', v_locked_until,
      'remainingAttempts', 0,
      'error', '3 mauvais codes PIN. Accès bloqué pendant 15 minutes (alerte enregistrée).'
    );
  end if;

  update public.admin_pins
  set failed_attempts = v_attempts, locked_until = null
  where user_id = v_uid;

  insert into public.audit_logs (actor_id, actor_email, actor_role, action, target_type, target_label, details)
  values (
    v_uid, v_email, v_role, 'pin_failed', 'securite',
    'Tentative de code PIN incorrecte',
    jsonb_build_object('attempt', v_attempts, 'remaining', 3 - v_attempts)
  );

  return jsonb_build_object(
    'ok', false,
    'locked', false,
    'remainingAttempts', 3 - v_attempts,
    'error', format('Code PIN incorrect. Il vous reste %s tentative(s).', 3 - v_attempts)
  );
end;
$$;

create or replace function public.change_admin_pin(p_old_pin text, p_new_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_check jsonb;
  v_uid uuid := auth.uid();
  v_email text := '';
  v_role text := '';
begin
  if v_uid is null or not public.is_admin() then
    return jsonb_build_object('ok', false, 'error', 'Accès non autorisé.');
  end if;

  if p_new_pin is null or p_new_pin !~ '^[0-9]{6}$' then
    return jsonb_build_object('ok', false, 'error', 'Le nouveau code PIN doit contenir exactement 6 chiffres.');
  end if;

  v_check := public.verify_admin_pin(p_old_pin);
  if coalesce((v_check->>'ok')::boolean, false) = false then
    return v_check;
  end if;

  update public.admin_pins
  set pin_hash = crypt(p_new_pin, gen_salt('bf')),
      failed_attempts = 0,
      locked_until = null,
      updated_at = now()
  where user_id = v_uid;

  select coalesce(u.email, '') into v_email from auth.users u where u.id = v_uid;
  select coalesce(a.role, 'admin') into v_role from public.admins a where a.user_id = v_uid;
  insert into public.audit_logs (actor_id, actor_email, actor_role, action, target_type, target_label, details)
  values (v_uid, v_email, v_role, 'pin_changed', 'securite', 'Code PIN modifié', '{}'::jsonb);

  return jsonb_build_object('ok', true);
end;
$$;

grant execute on function public.has_admin_pin() to authenticated;
grant execute on function public.set_admin_pin(text) to authenticated;
grant execute on function public.verify_admin_pin(text) to authenticated;
grant execute on function public.change_admin_pin(text, text) to authenticated;
