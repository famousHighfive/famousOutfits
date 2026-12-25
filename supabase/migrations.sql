-- FamousOutfits — schéma de production Supabase/PostgreSQL
-- Exécuter dans l'éditeur SQL Supabase. Les clés secrètes ne sont jamais utilisées côté React.

create extension if not exists pgcrypto;

create table if not exists public.product_colors (
  id uuid primary key default gen_random_uuid(),
  modele text not null default 'Clothes top',
  nom text not null,
  code_hex text not null,
  photo text not null,
  ordre integer not null default 0,
  publie boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.creations (
  id uuid primary key default gen_random_uuid(),
  titre text not null,
  tissu text not null,
  description text not null default '',
  photos jsonb not null default '[]'::jsonb,
  prenom_affiche text,
  date_accord date,
  date_creation date not null default current_date,
  publie boolean not null default false,
  created_at timestamptz not null default now(),
  constraint creations_accord_obligatoire check (not publie or date_accord is not null)
);

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  titre text not null,
  description text not null default '',
  url_externe text not null,
  publie boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.measure_tickets (
  id uuid primary key default gen_random_uuid(),
  jeton text not null unique default encode(gen_random_bytes(16), 'hex'), -- 128 bits
  client text not null,
  contact text not null,
  type_vetement text not null check (type_vetement in ('haut', 'robe', 'jupe', 'pantalon')),
  statut text not null default 'cree' check (statut in ('cree', 'rempli', 'verifie')),
  expiration timestamptz not null default (now() + interval '14 days'),
  date_envoi timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.measurements (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null unique references public.measure_tickets(id) on delete cascade,
  declarees jsonb not null default '{}'::jsonb,
  reales jsonb not null default '{}'::jsonb,
  date_envoi timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.settings (
  id boolean primary key default true check (id),
  whatsapp text not null default '',
  instagram text not null default '',
  tiktok text not null default '',
  youtube text not null default '',
  a_propos text not null default ''
);
insert into public.settings (id) values (true) on conflict (id) do nothing;

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Fonction interne pour éviter une récursion RLS sur admins.
create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

alter table public.product_colors enable row level security;
alter table public.creations enable row level security;
alter table public.videos enable row level security;
alter table public.measure_tickets enable row level security;
alter table public.measurements enable row level security;
alter table public.settings enable row level security;
alter table public.admins enable row level security;

-- Lecture publique : uniquement le contenu publié. Aucun ticket ni mesure exposé.
create policy "product_colors_public_read" on public.product_colors
  for select to anon, authenticated using (publie = true);
create policy "creations_public_read" on public.creations
  for select to anon, authenticated using (publie = true and date_accord is not null);
create policy "videos_public_read" on public.videos
  for select to anon, authenticated using (publie = true);
create policy "settings_public_read" on public.settings
  for select to anon, authenticated using (true);

-- Écriture réservée à l'unique administratrice (via admins).
create policy "product_colors_admin_all" on public.product_colors
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "creations_admin_all" on public.creations
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "videos_admin_all" on public.videos
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "settings_admin_all" on public.settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "tickets_admin_all" on public.measure_tickets
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "measurements_admin_all" on public.measurements
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins_own_read" on public.admins
  for select to authenticated using (auth.uid() = user_id);

-- Privilèges : pas de grant direct sur les tickets/mesures pour anon.
revoke all on public.measure_tickets, public.measurements from anon;
grant select, insert, update, delete on public.measure_tickets, public.measurements to authenticated;
grant select on public.product_colors, public.creations, public.videos, public.settings to anon, authenticated;
grant insert, update, delete on public.product_colors, public.creations, public.videos, public.settings to authenticated;
revoke all on public.admins from anon;
grant select on public.admins to authenticated;

-- RPC publique privée par jeton : aucune table de ticket n'est accessible directement.
create or replace function public.get_ticket(p_token text)
returns jsonb
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  t record;
  m jsonb;
begin
  select * into t from public.measure_tickets
  where jeton = p_token and statut = 'cree' and expiration > now();
  if not found then
    return null;
  end if;
  select declarees into m from public.measurements where ticket_id = t.id;
  return jsonb_build_object('ticket', to_jsonb(t), 'declared', coalesce(m, '{}'::jsonb));
end;
$$;

create or replace function public.submit_measurements(p_token text, p_values jsonb)
returns boolean
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  t record;
begin
  if p_values is null or jsonb_typeof(p_values) <> 'object' then
    raise exception 'Valeurs de mesures invalides';
  end if;
  select * into t from public.measure_tickets
  where jeton = p_token and statut = 'cree' and expiration > now()
  for update;
  if not found then
    return false;
  end if;
  insert into public.measurements (ticket_id, declarees, date_envoi)
  values (t.id, p_values, now())
  on conflict (ticket_id) do update
    set declarees = excluded.declarees, date_envoi = now(), updated_at = now();
  update public.measure_tickets
  set statut = 'rempli', date_envoi = now()
  where id = t.id;
  return true;
end;
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;
revoke all on function public.get_ticket(text) from public;
revoke all on function public.submit_measurements(text, jsonb) from public;
grant execute on function public.get_ticket(text) to anon, authenticated;
grant execute on function public.submit_measurements(text, jsonb) to anon, authenticated;

-- Stockage Supabase (à adapter aux buckets) : les photos de réalisations ne sont
-- téléversées que après l'accord du client. Ne pas exposer de bucket public pour les mesures.
-- Exemple de bucket privé : insert into storage.buckets (id, name, public) values ('realisation-photos', 'realisation-photos', false);

-- ---------------------------------------------------------------------------
-- Collection : plusieurs tenues, chacune avec ses variantes de tissu / motif.
-- product_colors ci-dessus est conservé uniquement pour les anciennes données.
-- ---------------------------------------------------------------------------
create table if not exists public.outfits (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  categorie text not null default 'Tenues',
  description text not null default '',
  prix numeric(12, 2),
  devise text not null default 'FCFA',
  tailles jsonb not null default '[]'::jsonb,
  photo_couverture text not null default '',
  ordre integer not null default 0,
  publie boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.outfit_variants (
  id uuid primary key default gen_random_uuid(),
  outfit_id uuid not null references public.outfits(id) on delete cascade,
  nom text not null,
  code_hex text,
  photo text not null,
  ordre integer not null default 0,
  publie boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.outfits enable row level security;
alter table public.outfit_variants enable row level security;

create policy "outfits_public_read" on public.outfits
  for select to anon, authenticated using (publie = true);
create policy "outfit_variants_public_read" on public.outfit_variants
  for select to anon, authenticated using (
    publie = true and exists (
      select 1 from public.outfits o where o.id = outfit_id and o.publie = true
    )
  );
create policy "outfits_admin_all" on public.outfits
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "outfit_variants_admin_all" on public.outfit_variants
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.outfits, public.outfit_variants to anon, authenticated;
grant insert, update, delete on public.outfits, public.outfit_variants to authenticated;

-- Bucket public pour les images de la collection. Les mesures restent dans des
-- tables privées et ne doivent jamais être déposées dans ce bucket.
insert into storage.buckets (id, name, public)
values ('outfits', 'outfits', true)
on conflict (id) do update set public = true;

create policy "outfits_storage_public_read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'outfits');
create policy "outfits_storage_admin_insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'outfits' and public.is_admin());
create policy "outfits_storage_admin_update" on storage.objects
  for update to authenticated using (bucket_id = 'outfits' and public.is_admin())
  with check (bucket_id = 'outfits' and public.is_admin());
create policy "outfits_storage_admin_delete" on storage.objects
  for delete to authenticated using (bucket_id = 'outfits' and public.is_admin());

-- ---------------------------------------------------------------------------
-- Formats de mesures réutilisables et copie des mesures dans chaque ticket.
-- ---------------------------------------------------------------------------
alter table public.measure_tickets add column if not exists sexe text not null default 'Non précisé';
alter table public.measure_tickets add column if not exists format_id uuid;
alter table public.measure_tickets add column if not exists format_name text not null default 'Mesures personnalisées';
alter table public.measure_tickets add column if not exists fields jsonb not null default '[]'::jsonb;
alter table public.measure_tickets drop constraint if exists measure_tickets_type_vetement_check;
alter table public.measure_tickets add constraint measure_tickets_type_vetement_check
  check (type_vetement in ('haut', 'robe', 'jupe', 'pantalon', 'accessoire', 'autre'));

create table if not exists public.measurement_formats (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  garment text not null default 'haut' check (garment in ('haut', 'robe', 'jupe', 'pantalon', 'accessoire', 'autre')),
  fields jsonb not null default '[]'::jsonb,
  custom boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.measurement_formats enable row level security;
create policy "measurement_formats_admin_all" on public.measurement_formats
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.measurement_formats from anon;
grant select, insert, update, delete on public.measurement_formats to authenticated;

-- Les formats sont privés : le client reçoit uniquement les champs figés dans
-- son ticket via get_ticket, jamais la liste complète des formats de l'atelier.
