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
-- 1. Administratrice unique
-- -----------------------------------------------------------------------------
create table if not exists public.admins (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.admins where user_id = auth.uid()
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

insert into public.categories (nom, ordre)
values
  ('Robes', 1),
  ('Hauts', 2),
  ('Jupes', 3),
  ('Ensembles', 4),
  ('Sacs & accessoires', 5),
  ('Boubous', 6)
on conflict (nom) do nothing;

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

-- Compatibilité si la table existait déjà avec l'ancienne contrainte
alter table public.creations drop constraint if exists creations_accord_obligatoire;
alter table public.creations alter column tissu set default '';
alter table public.creations add column if not exists photos jsonb not null default '[]'::jsonb;
alter table public.creations add column if not exists video_url text not null default '';
alter table public.creations add column if not exists client_promo text not null default '';
alter table public.creations add column if not exists client_note text not null default '';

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
  publie boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_videos_publie_created
  on public.videos (publie, created_at desc);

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
-- 9. Row Level Security (RLS) sur TOUTES les tables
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

revoke all on public.admins, public.measurement_formats, public.measure_tickets, public.measurements, public.assistant_rate_limits from anon;
revoke all on public.assistant_rate_limits from authenticated;
grant select on public.admins to authenticated;
grant select on public.categories, public.outfits, public.outfit_variants, public.creations, public.videos, public.settings to anon, authenticated;
grant insert, update, delete on public.categories, public.outfits, public.outfit_variants, public.creations, public.videos, public.settings to authenticated;
grant select, insert, update, delete on public.measurement_formats, public.measure_tickets, public.measurements to authenticated;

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
-- 12. Formats de mesures par défaut (configuration métier)
-- -----------------------------------------------------------------------------
insert into public.measurement_formats (id, name, garment, fields, custom)
values
  (
    '00000000-0000-0000-0000-000000000001',
    'Haut / Top / Chemise',
    'haut',
    '[
      {"id":"encolure","label":"Encolure","hint":"Tour du cou, à la base du cou.","zone":"haut"},
      {"id":"carrure_devant","label":"Carrure devant","hint":"D’une épaule à l’autre, devant.","zone":"haut"},
      {"id":"carrure_dos","label":"Carrure dos","hint":"D’une épaule à l’autre, dans le dos.","zone":"haut"},
      {"id":"poitrine","label":"Poitrine","hint":"Au plus fort, sans serrer.","zone":"haut"},
      {"id":"sous_poitrine","label":"Sous-poitrine","hint":"Juste sous la poitrine.","zone":"haut"},
      {"id":"taille","label":"Tour de taille","hint":"Au creux de la taille.","zone":"haut"},
      {"id":"longueur_epaule","label":"Longueur d’épaule","hint":"De l’encolure à l’épaule.","zone":"haut"},
      {"id":"longueur_manche","label":"Longueur de manche","hint":"De l’épaule au poignet.","zone":"haut"},
      {"id":"tour_bras","label":"Tour de bras","hint":"Au plus fort du bras.","zone":"haut"},
      {"id":"poignet","label":"Poignet","hint":"Tour du poignet.","zone":"haut"},
      {"id":"longueur_haut","label":"Longueur du haut","hint":"De l’épaule à la taille / au bas souhaité.","zone":"haut"}
    ]'::jsonb,
    false
  ),
  (
    '00000000-0000-0000-0000-000000000002',
    'Robe / Bomba',
    'robe',
    '[
      {"id":"encolure","label":"Encolure","hint":"Tour du cou, à la base du cou.","zone":"haut"},
      {"id":"carrure_devant","label":"Carrure devant","hint":"D’une épaule à l’autre, devant.","zone":"haut"},
      {"id":"carrure_dos","label":"Carrure dos","hint":"D’une épaule à l’autre, dans le dos.","zone":"haut"},
      {"id":"poitrine","label":"Poitrine","hint":"Au plus fort, sans serrer.","zone":"haut"},
      {"id":"sous_poitrine","label":"Sous-poitrine","hint":"Juste sous la poitrine.","zone":"haut"},
      {"id":"taille","label":"Tour de taille","hint":"Au creux de la taille.","zone":"haut"},
      {"id":"longueur_epaule","label":"Longueur d’épaule","hint":"De l’encolure à l’épaule.","zone":"haut"},
      {"id":"longueur_manche","label":"Longueur de manche","hint":"De l’épaule au poignet.","zone":"haut"},
      {"id":"tour_bras","label":"Tour de bras","hint":"Au plus fort du bras.","zone":"haut"},
      {"id":"poignet","label":"Poignet","hint":"Tour du poignet.","zone":"haut"},
      {"id":"longueur_haut","label":"Longueur du haut","hint":"De l’épaule à la taille / au bas souhaité.","zone":"haut"},
      {"id":"hanches","label":"Hanches","hint":"Au plus fort des hanches.","zone":"bas"},
      {"id":"taille_genou","label":"Taille-genou","hint":"Hauteur de la taille au genou.","zone":"bas"},
      {"id":"taille_sol","label":"Taille-sol","hint":"Hauteur de la taille au sol.","zone":"bas"},
      {"id":"tour_cuisse","label":"Tour de cuisse","hint":"Au plus fort de la cuisse.","zone":"bas"},
      {"id":"entrejambe","label":"Entrejambe","hint":"De l’entrejambe à la cheville.","zone":"bas"},
      {"id":"longueur_voulue","label":"Longueur voulue","hint":"Longueur finale souhaitée du vêtement.","zone":"bas"}
    ]'::jsonb,
    false
  ),
  (
    '00000000-0000-0000-0000-000000000003',
    'Jupe',
    'jupe',
    '[
      {"id":"taille","label":"Tour de taille","hint":"Au creux de la taille.","zone":"haut"},
      {"id":"hanches","label":"Hanches","hint":"Au plus fort des hanches.","zone":"bas"},
      {"id":"taille_genou","label":"Taille-genou","hint":"Hauteur de la taille au genou.","zone":"bas"},
      {"id":"taille_sol","label":"Taille-sol","hint":"Hauteur de la taille au sol.","zone":"bas"},
      {"id":"longueur_voulue","label":"Longueur voulue","hint":"Longueur finale souhaitée du vêtement.","zone":"bas"}
    ]'::jsonb,
    false
  ),
  (
    '00000000-0000-0000-0000-000000000004',
    'Pantalon / Agavo',
    'pantalon',
    '[
      {"id":"taille","label":"Tour de taille","hint":"Au creux de la taille.","zone":"haut"},
      {"id":"hanches","label":"Hanches","hint":"Au plus fort des hanches.","zone":"bas"},
      {"id":"taille_genou","label":"Taille-genou","hint":"Hauteur de la taille au genou.","zone":"bas"},
      {"id":"taille_sol","label":"Taille-sol","hint":"Hauteur de la taille au sol.","zone":"bas"},
      {"id":"tour_cuisse","label":"Tour de cuisse","hint":"Au plus fort de la cuisse.","zone":"bas"},
      {"id":"entrejambe","label":"Entrejambe","hint":"De l’entrejambe à la cheville.","zone":"bas"},
      {"id":"longueur_voulue","label":"Longueur voulue","hint":"Longueur finale souhaitée du vêtement.","zone":"bas"}
    ]'::jsonb,
    false
  )
on conflict (id) do nothing;
