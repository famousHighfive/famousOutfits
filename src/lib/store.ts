/**
 * Couche d'accès aux données 100 % Supabase (plus aucun mode démo ni identifiant en dur).
 * Inclut un cache mémoire léger sur les lectures publiques pour des navigations instantanées.
 */
import type { GarmentType, MeasureDef } from '../config/measures'
import { extractOutfitStoragePath, removeStorageFile, signCreationPhotos } from './images'
import { requireSupabase, supabase } from './supabase'

export interface OutfitVariant {
  id: string
  outfitId: string
  name: string
  hex: string | null
  photo: string
  order: number
  published: boolean
}

export interface Outfit {
  id: string
  name: string
  category: string
  description: string
  price: number | null
  currency: string
  sizes: string[]
  coverPhoto: string
  videoUrl: string
  variants: OutfitVariant[]
  order: number
  published: boolean
}

export interface MeasurementFormat {
  id: string
  name: string
  garment: GarmentType
  fields: MeasureDef[]
  custom: boolean
}

export interface Creation {
  id: string
  title: string
  fabric: string
  description: string
  photoPath: string
  photoUrl: string
  clientName: string | null
  agreementDate: string | null
  date: string
  published: boolean
}

export interface VideoItem {
  id: string
  slug: string
  title: string
  description: string
  url: string
  coverUrl: string
  published: boolean
}

export type TicketStatus = 'cree' | 'rempli' | 'verifie'

export interface Ticket {
  id: string
  token: string
  client: string
  contact: string
  garment: GarmentType
  sexe: string
  formatId: string | null
  formatName: string
  fields: MeasureDef[]
  status: TicketStatus
  createdAt: string
  expiresAt: string
  submittedAt: string | null
  declared: Record<string, string>
  real: Record<string, string>
}

export interface PublicTicket {
  client: string
  sexe: string
  garment: GarmentType
  formatName: string
  fields: MeasureDef[]
  expiresAt: string
}

export interface Settings {
  whatsapp: string
  instagram: string
  tiktok: string
  youtube: string
  about: string
  assistantEnabled: boolean
  assistantWelcome: string
}

export const EMPTY_SETTINGS: Settings = {
  whatsapp: '',
  instagram: '',
  tiktok: '',
  youtube: '',
  about: '',
  assistantEnabled: true,
  assistantWelcome:
    'Bonjour ! Je suis Agossi, l’assistante de Mechide chez FamousOutfits. Comment puis-je vous aider aujourd’hui ?',
}

const DRAFT_PREFIX = 'famousoutfits_draft_'
const CACHE_TTL_MS = 60_000

interface CacheEntry<T> {
  value: T
  at: number
}

const cache = {
  settings: null as CacheEntry<Settings> | null,
  outfits: null as CacheEntry<Outfit[]> | null,
  creations: null as CacheEntry<Creation[]> | null,
  videos: null as CacheEntry<VideoItem[]> | null,
}

function getCached<T>(entry: CacheEntry<T> | null): T | null {
  if (!entry) return null
  if (Date.now() - entry.at > CACHE_TTL_MS) return null
  return entry.value
}

export function clearPublicCache(key?: keyof typeof cache) {
  if (key) {
    cache[key] = null
    return
  }
  cache.settings = null
  cache.outfits = null
  cache.creations = null
  cache.videos = null
}

// -----------------------------------------------------------------------------
// Mappers DB <-> Front
// -----------------------------------------------------------------------------
interface DbOutfitVariant {
  id: string
  outfit_id: string
  nom: string
  code_hex: string | null
  photo: string
  ordre: number
  publie: boolean
}

interface DbOutfit {
  id: string
  nom: string
  categorie: string
  description: string
  prix: number | string | null
  devise: string
  tailles: unknown
  photo_couverture: string
  video_url?: string
  ordre: number
  publie: boolean
  outfit_variants?: DbOutfitVariant[]
}

function mapOutfit(row: DbOutfit): Outfit {
  const variants = (row.outfit_variants ?? [])
    .map((v) => ({
      id: v.id,
      outfitId: v.outfit_id,
      name: v.nom,
      hex: v.code_hex,
      photo: v.photo,
      order: v.ordre,
      published: v.publie,
    }))
    .sort((a, b) => a.order - b.order)

  return {
    id: row.id,
    name: row.nom,
    category: row.categorie,
    description: row.description,
    price: row.prix === null ? null : Number(row.prix),
    currency: row.devise || 'FCFA',
    sizes: Array.isArray(row.tailles) ? row.tailles.filter((s): s is string => typeof s === 'string') : [],
    coverPhoto: row.photo_couverture,
    videoUrl: row.video_url ?? '',
    variants,
    order: row.ordre,
    published: row.publie,
  }
}

interface DbCreation {
  id: string
  titre: string
  tissu: string
  description: string
  photo_path: string
  prenom_affiche: string | null
  date_accord: string | null
  date_creation: string
  publie: boolean
}

function mapCreation(row: DbCreation, signedUrls: Record<string, string>): Creation {
  return {
    id: row.id,
    title: row.titre,
    fabric: row.tissu,
    description: row.description,
    photoPath: row.photo_path,
    photoUrl: signedUrls[row.photo_path] ?? '',
    clientName: row.prenom_affiche,
    agreementDate: row.date_accord,
    date: row.date_creation,
    published: row.publie,
  }
}

interface DbVideo {
  id: string
  slug: string
  titre: string
  description: string
  url_externe: string
  cover_url: string
  publie: boolean
}

function mapVideo(row: DbVideo): VideoItem {
  return {
    id: row.id,
    slug: row.slug,
    title: row.titre,
    description: row.description,
    url: row.url_externe,
    coverUrl: row.cover_url ?? '',
    published: row.publie,
  }
}

interface DbSettings {
  whatsapp: string
  instagram: string
  tiktok: string
  youtube: string
  a_propos: string
  assistant_enabled?: boolean
  assistant_welcome?: string
}

function mapSettings(row: DbSettings | null): Settings {
  if (!row) return EMPTY_SETTINGS
  return {
    whatsapp: row.whatsapp ?? '',
    instagram: row.instagram ?? '',
    tiktok: row.tiktok ?? '',
    youtube: row.youtube ?? '',
    about: row.a_propos ?? '',
    assistantEnabled: row.assistant_enabled ?? true,
    assistantWelcome: row.assistant_welcome || EMPTY_SETTINGS.assistantWelcome,
  }
}

// -----------------------------------------------------------------------------
// Lectures publiques
// -----------------------------------------------------------------------------
export async function fetchSettings(force = false): Promise<Settings> {
  if (!supabase) return EMPTY_SETTINGS
  if (!force) {
    const cached = getCached(cache.settings)
    if (cached) return cached
  }
  const { data, error } = await supabase
    .from('settings')
    .select('whatsapp, instagram, tiktok, youtube, a_propos, assistant_enabled, assistant_welcome')
    .eq('id', true)
    .maybeSingle()
  if (error) throw new Error(error.message)
  const settings = mapSettings(data)
  cache.settings = { value: settings, at: Date.now() }
  return settings
}

export async function fetchPublicOutfits(force = false): Promise<Outfit[]> {
  if (!force) {
    const cached = getCached(cache.outfits)
    if (cached) return cached
  }
  const client = requireSupabase()
  const { data, error } = await client
    .from('outfits')
    .select('id, nom, categorie, description, prix, devise, tailles, photo_couverture, video_url, ordre, publie, outfit_variants(id, outfit_id, nom, code_hex, photo, ordre, publie)')
    .eq('publie', true)
    .order('ordre', { ascending: true })
  if (error) throw new Error(error.message)
  const outfits = ((data ?? []) as DbOutfit[]).map(mapOutfit).map((outfit) => ({
    ...outfit,
    variants: outfit.variants.filter((v) => v.published),
  }))
  cache.outfits = { value: outfits, at: Date.now() }
  return outfits
}

export async function fetchPublicOutfitById(id: string): Promise<Outfit | null> {
  const cached = getCached(cache.outfits)
  if (cached) {
    const found = cached.find((o) => o.id === id)
    if (found) return found
  }
  const client = requireSupabase()
  const { data, error } = await client
    .from('outfits')
    .select('id, nom, categorie, description, prix, devise, tailles, photo_couverture, video_url, ordre, publie, outfit_variants(id, outfit_id, nom, code_hex, photo, ordre, publie)')
    .eq('id', id)
    .eq('publie', true)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null
  const outfit = mapOutfit(data as DbOutfit)
  return { ...outfit, variants: outfit.variants.filter((v) => v.published) }
}

export async function fetchPublicCreations(force = false): Promise<Creation[]> {
  if (!force) {
    const cached = getCached(cache.creations)
    if (cached) return cached
  }
  const client = requireSupabase()
  const { data, error } = await client
    .from('creations')
    .select('id, titre, tissu, description, photo_path, prenom_affiche, date_accord, date_creation, publie')
    .eq('publie', true)
    .not('date_accord', 'is', null)
    .order('date_creation', { ascending: false })
  if (error) throw new Error(error.message)
  const rows = (data ?? []) as DbCreation[]
  const signed = await signCreationPhotos(rows.map((r) => r.photo_path))
  const creations = rows.map((row) => mapCreation(row, signed))
  cache.creations = { value: creations, at: Date.now() }
  return creations
}

export async function fetchPublicCreationById(id: string): Promise<Creation | null> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('creations')
    .select('id, titre, tissu, description, photo_path, prenom_affiche, date_accord, date_creation, publie')
    .eq('id', id)
    .eq('publie', true)
    .not('date_accord', 'is', null)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null
  const row = data as DbCreation
  const signed = await signCreationPhotos([row.photo_path])
  return mapCreation(row, signed)
}

export async function fetchPublicVideos(force = false): Promise<VideoItem[]> {
  if (!force) {
    const cached = getCached(cache.videos)
    if (cached) return cached
  }
  const client = requireSupabase()
  const { data, error } = await client
    .from('videos')
    .select('id, slug, titre, description, url_externe, cover_url, publie')
    .eq('publie', true)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  const videos = ((data ?? []) as DbVideo[]).map(mapVideo)
  cache.videos = { value: videos, at: Date.now() }
  return videos
}

export async function fetchPublicVideoBySlug(slug: string): Promise<VideoItem | null> {
  const cached = getCached(cache.videos)
  if (cached) {
    const found = cached.find((v) => v.slug === slug)
    if (found) return found
  }
  const client = requireSupabase()
  const { data, error } = await client
    .from('videos')
    .select('id, slug, titre, description, url_externe, cover_url, publie')
    .eq('slug', slug)
    .eq('publie', true)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data ? mapVideo(data as DbVideo) : null
}

// -----------------------------------------------------------------------------
// RPC publiques (formulaire de mesures privé par jeton 128 bits)
// -----------------------------------------------------------------------------
export async function fetchTicketByToken(token: string): Promise<PublicTicket | null> {
  const client = requireSupabase()
  const { data, error } = await client.rpc('get_ticket', { p_token: token })
  if (error) throw new Error(error.message)
  if (!data || typeof data !== 'object') return null
  return data as PublicTicket
}

export async function submitTicketMeasurements(token: string, values: Record<string, string>): Promise<boolean> {
  const client = requireSupabase()
  const { data, error } = await client.rpc('submit_measurements', {
    p_token: token,
    p_values: values,
  })
  if (error) throw new Error(error.message)
  if (data === true) {
    try { localStorage.removeItem(DRAFT_PREFIX + token) } catch { /* ignore */ }
  }
  return data === true
}

export function loadDraft(token: string): Record<string, string> {
  try {
    const raw = localStorage.getItem(DRAFT_PREFIX + token)
    return raw ? (JSON.parse(raw) as Record<string, string>) : {}
  } catch {
    return {}
  }
}

export function saveDraft(token: string, values: Record<string, string>) {
  try {
    localStorage.setItem(DRAFT_PREFIX + token, JSON.stringify(values))
  } catch { /* ignore quota */ }
}

// -----------------------------------------------------------------------------
// Authentification admin (Supabase Auth uniquement)
// -----------------------------------------------------------------------------
export async function checkIsAdmin(): Promise<boolean> {
  if (!supabase) return false
  const { data: sessionData } = await supabase.auth.getSession()
  if (!sessionData.session) return false
  const { data, error } = await supabase.rpc('is_admin')
  if (error) return false
  return data === true
}

export async function signInAdmin(email: string, password: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.auth.signInWithPassword({ email: email.trim(), password })
  if (error) throw new Error('Identifiants invalides.')
  const ok = await checkIsAdmin()
  if (!ok) {
    await client.auth.signOut()
    throw new Error('Ce compte n’est pas autorisé à administrer FamousOutfits.')
  }
}

export async function signOutAdmin(): Promise<void> {
  if (!supabase) return
  await supabase.auth.signOut()
}

// -----------------------------------------------------------------------------
// Administration — Collection
// -----------------------------------------------------------------------------
export async function fetchAllOutfitsAdmin(): Promise<Outfit[]> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('outfits')
    .select('id, nom, categorie, description, prix, devise, tailles, photo_couverture, video_url, ordre, publie, outfit_variants(id, outfit_id, nom, code_hex, photo, ordre, publie)')
    .order('ordre', { ascending: true })
  if (error) throw new Error(error.message)
  return ((data ?? []) as DbOutfit[]).map(mapOutfit)
}

export async function saveOutfitAdmin(outfit: Omit<Outfit, 'id' | 'variants'> & { id?: string; variants: Array<Omit<OutfitVariant, 'id' | 'outfitId'> & { id?: string }> }, removedPhotoUrls: string[] = []): Promise<void> {
  const client = requireSupabase()
  const payload = {
    nom: outfit.name,
    categorie: outfit.category,
    description: outfit.description,
    prix: outfit.price,
    devise: outfit.currency,
    tailles: outfit.sizes,
    photo_couverture: outfit.coverPhoto,
    video_url: outfit.videoUrl,
    ordre: outfit.order,
    publie: outfit.published,
  }

  let outfitId = outfit.id
  if (outfitId) {
    const { error } = await client.from('outfits').update(payload).eq('id', outfitId)
    if (error) throw new Error(error.message)
  } else {
    const { data, error } = await client.from('outfits').insert(payload).select('id').single()
    if (error) throw new Error(error.message)
    outfitId = data.id as string
  }

  // Synchroniser les variantes : supprimer celles retirées puis upserter les restantes.
  const { data: existingRows } = await client
    .from('outfit_variants')
    .select('id, photo')
    .eq('outfit_id', outfitId)
  const keptIds = new Set(outfit.variants.map((v) => v.id).filter(Boolean))
  const toDelete = (existingRows ?? []).filter((r) => !keptIds.has(r.id))
  if (toDelete.length > 0) {
    await client.from('outfit_variants').delete().in('id', toDelete.map((r) => r.id))
    for (const row of toDelete) {
      removedPhotoUrls.push(row.photo as string)
    }
  }

  for (let index = 0; index < outfit.variants.length; index++) {
    const v = outfit.variants[index]
    const vPayload = {
      outfit_id: outfitId,
      nom: v.name,
      code_hex: v.hex || null,
      photo: v.photo,
      ordre: index + 1,
      publie: v.published,
    }
    if (v.id) {
      const { error } = await client.from('outfit_variants').update(vPayload).eq('id', v.id)
      if (error) throw new Error(error.message)
    } else {
      const { error } = await client.from('outfit_variants').insert(vPayload)
      if (error) throw new Error(error.message)
    }
  }

  // Nettoyage best-effort des fichiers devenus orphelins.
  const stillUsed = new Set([outfit.coverPhoto, outfit.videoUrl, ...outfit.variants.map((v) => v.photo)].filter(Boolean))
  for (const url of removedPhotoUrls) {
    if (!stillUsed.has(url)) {
      await removeStorageFile('outfits', extractOutfitStoragePath(url))
    }
  }

  clearPublicCache('outfits')
}

export async function toggleOutfitPublishedAdmin(id: string, published: boolean): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('outfits').update({ publie: published }).eq('id', id)
  if (error) throw new Error(error.message)
  clearPublicCache('outfits')
}

export async function updateOutfitOrderAdmin(id: string, order: number): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('outfits').update({ ordre: order }).eq('id', id)
  if (error) throw new Error(error.message)
  clearPublicCache('outfits')
}

export async function deleteOutfitAdmin(outfit: Outfit): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('outfits').delete().eq('id', outfit.id)
  if (error) throw new Error(error.message)
  const paths = new Set(
    [outfit.coverPhoto, outfit.videoUrl, ...outfit.variants.map((v) => v.photo)]
      .filter(Boolean)
      .map(extractOutfitStoragePath)
      .filter((p): p is string => Boolean(p)),
  )
  for (const path of paths) await removeStorageFile('outfits', path)
  clearPublicCache('outfits')
}

// -----------------------------------------------------------------------------
// Administration — Réalisations clients (bucket privé + accord obligatoire)
// -----------------------------------------------------------------------------
export async function fetchAllCreationsAdmin(): Promise<Creation[]> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('creations')
    .select('id, titre, tissu, description, photo_path, prenom_affiche, date_accord, date_creation, publie')
    .order('date_creation', { ascending: false })
  if (error) throw new Error(error.message)
  const rows = (data ?? []) as DbCreation[]
  const signed = await signCreationPhotos(rows.map((r) => r.photo_path))
  return rows.map((row) => mapCreation(row, signed))
}

export async function saveCreationAdmin(input: {
  id?: string
  title: string
  fabric: string
  description: string
  photoPath: string
  clientName: string | null
  agreementDate: string | null
  date: string
  published: boolean
}): Promise<Creation> {
  const client = requireSupabase()
  const payload = {
    titre: input.title,
    tissu: input.fabric,
    description: input.description,
    photo_path: input.photoPath,
    prenom_affiche: input.clientName,
    date_accord: input.agreementDate,
    date_creation: input.date,
    publie: input.published,
  }
  const query = input.id
    ? client.from('creations').update(payload).eq('id', input.id)
    : client.from('creations').insert(payload)
  const { data, error } = await query
    .select('id, titre, tissu, description, photo_path, prenom_affiche, date_accord, date_creation, publie')
    .single()
  if (error) throw new Error(error.message)
  const row = data as DbCreation
  const signed = await signCreationPhotos([row.photo_path])
  clearPublicCache('creations')
  return mapCreation(row, signed)
}

export async function deleteCreationAdmin(creation: Creation): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('creations').delete().eq('id', creation.id)
  if (error) throw new Error(error.message)
  if (creation.photoPath) await removeStorageFile('realisation-photos', creation.photoPath)
  clearPublicCache('creations')
}

// -----------------------------------------------------------------------------
// Administration — Vidéos
// -----------------------------------------------------------------------------
export async function fetchAllVideosAdmin(): Promise<VideoItem[]> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('videos')
    .select('id, slug, titre, description, url_externe, cover_url, publie')
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return ((data ?? []) as DbVideo[]).map(mapVideo)
}

export async function saveVideoAdmin(video: Omit<VideoItem, 'id'> & { id?: string }): Promise<void> {
  const client = requireSupabase()
  const payload = {
    slug: video.slug,
    titre: video.title,
    description: video.description,
    url_externe: video.url,
    cover_url: video.coverUrl,
    publie: video.published,
  }
  const { error } = video.id
    ? await client.from('videos').update(payload).eq('id', video.id)
    : await client.from('videos').insert(payload)
  if (error) throw new Error(error.message)
  clearPublicCache('videos')
}

export async function toggleVideoPublishedAdmin(id: string, published: boolean): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('videos').update({ publie: published }).eq('id', id)
  if (error) throw new Error(error.message)
  clearPublicCache('videos')
}

export async function deleteVideoAdmin(video: VideoItem): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('videos').delete().eq('id', video.id)
  if (error) throw new Error(error.message)
  if (video.coverUrl) await removeStorageFile('outfits', extractOutfitStoragePath(video.coverUrl))
  clearPublicCache('videos')
}

// -----------------------------------------------------------------------------
// Administration — Formats de mesures
// -----------------------------------------------------------------------------
export async function fetchFormatsAdmin(): Promise<MeasurementFormat[]> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('measurement_formats')
    .select('id, name, garment, fields, custom')
    .order('custom', { ascending: true })
    .order('name', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []) as MeasurementFormat[]
}

export async function saveFormatAdmin(format: Omit<MeasurementFormat, 'id'> & { id?: string }): Promise<void> {
  const client = requireSupabase()
  const payload = {
    name: format.name,
    garment: format.garment,
    fields: format.fields,
    custom: format.custom,
  }
  const { error } = format.id
    ? await client.from('measurement_formats').update(payload).eq('id', format.id)
    : await client.from('measurement_formats').insert(payload)
  if (error) throw new Error(error.message)
}

export async function deleteFormatAdmin(id: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('measurement_formats').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

// -----------------------------------------------------------------------------
// Administration — Tickets & Mesures
// -----------------------------------------------------------------------------
interface DbTicketRow {
  id: string
  jeton: string
  client: string
  contact: string
  sexe: string
  type_vetement: GarmentType
  format_id: string | null
  format_name: string
  fields: MeasureDef[]
  statut: TicketStatus
  expiration: string
  date_envoi: string | null
  created_at: string
  measurements?: Array<{ declarees: Record<string, string>; reelles: Record<string, string> }> | { declarees: Record<string, string>; reelles: Record<string, string> } | null
}

export async function fetchTicketsAdmin(): Promise<Ticket[]> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('measure_tickets')
    .select('id, jeton, client, contact, sexe, type_vetement, format_id, format_name, fields, statut, expiration, date_envoi, created_at, measurements(declarees, reelles)')
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)

  return ((data ?? []) as DbTicketRow[]).map((row) => {
    const m = Array.isArray(row.measurements) ? row.measurements[0] : row.measurements
    return {
      id: row.id,
      token: row.jeton,
      client: row.client,
      contact: row.contact,
      sexe: row.sexe || 'Non précisé',
      garment: row.type_vetement,
      formatId: row.format_id,
      formatName: row.format_name,
      fields: Array.isArray(row.fields) ? row.fields : [],
      status: row.statut,
      createdAt: row.created_at,
      expiresAt: row.expiration,
      submittedAt: row.date_envoi,
      declared: m?.declarees ?? {},
      real: m?.reelles ?? {},
    }
  })
}

export async function createTicketAdmin(input: {
  client: string
  contact: string
  sexe: string
  garment: GarmentType
  formatId: string | null
  formatName: string
  fields: MeasureDef[]
}): Promise<{ token: string; client: string; contact: string }> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('measure_tickets')
    .insert({
      client: input.client,
      contact: input.contact,
      sexe: input.sexe,
      type_vetement: input.garment,
      format_id: input.formatId,
      format_name: input.formatName,
      fields: input.fields,
    })
    .select('jeton, client, contact')
    .single()
  if (error) throw new Error(error.message)
  return { token: data.jeton as string, client: data.client as string, contact: data.contact as string }
}

export async function saveRealMeasurementsAdmin(ticketId: string, real: Record<string, string>): Promise<void> {
  const client = requireSupabase()
  const { error } = await client
    .from('measurements')
    .upsert(
      { ticket_id: ticketId, reelles: real, updated_at: new Date().toISOString() },
      { onConflict: 'ticket_id' },
    )
  if (error) throw new Error(error.message)
}

export async function setTicketStatusAdmin(ticketId: string, status: TicketStatus): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('measure_tickets').update({ statut: status }).eq('id', ticketId)
  if (error) throw new Error(error.message)
}

export async function deleteTicketAdmin(ticketId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('measure_tickets').delete().eq('id', ticketId)
  if (error) throw new Error(error.message)
}

// -----------------------------------------------------------------------------
// Administration — Réglages
// -----------------------------------------------------------------------------
export async function saveSettingsAdmin(settings: Settings): Promise<void> {
  const client = requireSupabase()
  const { error } = await client
    .from('settings')
    .upsert(
      {
        id: true,
        whatsapp: settings.whatsapp.trim(),
        instagram: settings.instagram.trim(),
        tiktok: settings.tiktok.trim(),
        youtube: settings.youtube.trim(),
        a_propos: settings.about.trim(),
        assistant_enabled: settings.assistantEnabled,
        assistant_welcome: settings.assistantWelcome.trim(),
      },
      { onConflict: 'id' },
    )
  if (error) throw new Error(error.message)
  clearPublicCache('settings')
}
