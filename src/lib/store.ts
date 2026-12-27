/**
 * Couche d'accès aux données 100 % Supabase avec cache mémoire léger.
 */
import type { GarmentType, MeasureDef } from '../config/measures'
import { extractOutfitStoragePath, extractStoragePath, removeStorageFile } from './images'
import { requireSupabase, supabase } from './supabase'

export interface Category {
  id: string
  name: string
  order: number
}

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
  reference: string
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

export interface CreationPhoto {
  url: string
  label: string
  kind: 'realisation' | 'inspiration'
}

export interface Creation {
  id: string
  title: string
  fabric: string
  description: string
  photos: CreationPhoto[]
  videoUrl: string
  clientName: string | null
  clientPromo: string
  clientNote: string
  date: string
  published: boolean
}

export interface MeasurementFormat {
  id: string
  name: string
  garment: GarmentType
  fields: MeasureDef[]
  custom: boolean
}

export interface VideoItem {
  id: string
  slug: string
  title: string
  description: string
  url: string
  order: number
  published: boolean
}

export type TicketStatus = 'cree' | 'rempli' | 'verifie'

export interface ClientMeasureEntry {
  id: string
  label: string
  value: string
}

export interface ClientRecord {
  id: string
  name: string
  contact: string
  sexe: string
  notes: string
  measurements: ClientMeasureEntry[]
  createdAt: string
  updatedAt: string
}

export type AdminRole = 'admin' | 'super_admin'

export interface SuperAdminStats {
  totalVisits: number
  todayVisits: number
  weekVisits: number
  mobileVisits: number
  desktopVisits: number
  daily: Array<{ day: string; count: number }>
  topPages: Array<{ path: string; count: number }>
  counts: {
    categories: number
    outfitsTotal: number
    outfitsPublished: number
    creationsTotal: number
    creationsPublished: number
    videosTotal: number
    videosPublished: number
    formats: number
    clients: number
    ticketsPending: number
    ticketsReceived: number
    ticketsVerified: number
  }
}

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
  phone: string
  whatsapp: string
  email: string
  facebook: string
  instagram: string
  tiktok: string
  youtube: string
  about: string
  proJourney: string
  socialJourney: string
  assistantEnabled: boolean
  assistantWelcome: string
  assistantExtraInfo: string
  assistantRestrictions: string
}

export const EMPTY_SETTINGS: Settings = {
  phone: '',
  whatsapp: '',
  email: '',
  facebook: '',
  instagram: '',
  tiktok: '',
  youtube: '',
  about: '',
  proJourney: '',
  socialJourney: '',
  assistantEnabled: true,
  assistantWelcome:
    'Bonjour ! Je suis Agossi, l’assistante de Mechide chez FamousOutfits. Dis-moi ce que tu cherches ou comment je peux t’aider aujourd’hui !',
  assistantExtraInfo: '',
  assistantRestrictions: '',
}

const DRAFT_PREFIX = 'famousoutfits_draft_'
const CACHE_TTL_MS = 60_000

interface CacheEntry<T> { value: T; at: number }

const cache = {
  settings: null as CacheEntry<Settings> | null,
  categories: null as CacheEntry<Category[]> | null,
  outfits: null as CacheEntry<Outfit[]> | null,
  creations: null as CacheEntry<Creation[]> | null,
  videos: null as CacheEntry<VideoItem[]> | null,
}

function getCached<T>(entry: CacheEntry<T> | null): T | null {
  if (!entry) return null
  return Date.now() - entry.at <= CACHE_TTL_MS ? entry.value : null
}

export function clearPublicCache(key?: keyof typeof cache) {
  if (key) { cache[key] = null; return }
  cache.settings = null
  cache.categories = null
  cache.outfits = null
  cache.creations = null
  cache.videos = null
}

export function generateLocalRef(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = new Uint8Array(6)
  crypto.getRandomValues(bytes)
  return 'FO-' + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
}

// -----------------------------------------------------------------------------
// Mappers
// -----------------------------------------------------------------------------
interface DbOutfitVariant {
  id: string; outfit_id: string; nom: string; code_hex: string | null; photo: string; ordre: number; publie: boolean
}
interface DbOutfit {
  id: string; reference?: string; nom: string; categorie: string; description: string
  prix: number | string | null; devise: string; tailles: unknown
  photo_couverture: string; video_url?: string; ordre: number; publie: boolean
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
    reference: row.reference || row.id.slice(0, 8).toUpperCase(),
    name: row.nom,
    category: row.categorie,
    description: row.description,
    price: row.prix === null ? null : Number(row.prix),
    currency: row.devise || 'FCFA',
    sizes: Array.isArray(row.tailles) ? row.tailles.filter((s): s is string => typeof s === 'string') : [],
    coverPhoto: variants[0]?.photo || row.photo_couverture,
    videoUrl: row.video_url ?? '',
    variants,
    order: row.ordre,
    published: row.publie,
  }
}

interface DbCreation {
  id: string; titre: string; tissu: string; description: string
  photo_path?: string; photos?: unknown; video_url?: string
  prenom_affiche: string | null; client_promo?: string; client_note?: string
  date_creation: string; publie: boolean
}

function parseCreationPhotos(row: DbCreation): CreationPhoto[] {
  const list: CreationPhoto[] = []
  if (Array.isArray(row.photos)) {
    for (const item of row.photos) {
      if (item && typeof item === 'object') {
        const rec = item as Partial<CreationPhoto>
        if (typeof rec.url === 'string' && rec.url.trim()) {
          list.push({
            url: rec.url.trim(),
            label: typeof rec.label === 'string' ? rec.label.trim() : '',
            kind: rec.kind === 'inspiration' ? 'inspiration' : 'realisation',
          })
        }
      }
    }
  }
  if (list.length === 0 && row.photo_path && /^https?:\/\//i.test(row.photo_path)) {
    list.push({ url: row.photo_path, label: '', kind: 'realisation' })
  }
  return list.slice(0, 5)
}

function mapCreation(row: DbCreation): Creation {
  return {
    id: row.id,
    title: row.titre,
    fabric: row.tissu ?? '',
    description: row.description ?? '',
    photos: parseCreationPhotos(row),
    videoUrl: row.video_url ?? '',
    clientName: row.prenom_affiche,
    clientPromo: row.client_promo ?? '',
    clientNote: row.client_note ?? '',
    date: row.date_creation,
    published: row.publie,
  }
}

interface DbVideo {
  id: string; slug: string; titre: string; description: string; url_externe: string; ordre?: number; publie: boolean
}
function mapVideo(row: DbVideo): VideoItem {
  return {
    id: row.id,
    slug: row.slug,
    title: row.titre,
    description: row.description,
    url: row.url_externe,
    order: row.ordre ?? 0,
    published: row.publie,
  }
}

interface DbSettings {
  phone?: string; whatsapp?: string; email?: string; facebook?: string
  instagram?: string; tiktok?: string; youtube?: string
  a_propos?: string; pro_journey?: string; social_journey?: string
  assistant_enabled?: boolean; assistant_welcome?: string
  assistant_extra_info?: string; assistant_restrictions?: string
}

function mapSettings(row: DbSettings | null): Settings {
  if (!row) return EMPTY_SETTINGS
  return {
    phone: row.phone ?? '',
    whatsapp: row.whatsapp ?? '',
    email: row.email ?? '',
    facebook: row.facebook ?? '',
    instagram: row.instagram ?? '',
    tiktok: row.tiktok ?? '',
    youtube: row.youtube ?? '',
    about: row.a_propos ?? '',
    proJourney: row.pro_journey ?? '',
    socialJourney: row.social_journey ?? '',
    assistantEnabled: row.assistant_enabled ?? true,
    assistantWelcome: row.assistant_welcome || EMPTY_SETTINGS.assistantWelcome,
    assistantExtraInfo: row.assistant_extra_info ?? '',
    assistantRestrictions: row.assistant_restrictions ?? '',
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
    .select('phone, whatsapp, email, facebook, instagram, tiktok, youtube, a_propos, pro_journey, social_journey, assistant_enabled, assistant_welcome, assistant_extra_info, assistant_restrictions')
    .eq('id', true)
    .maybeSingle()
  if (error) throw new Error(error.message)
  const settings = mapSettings(data)
  cache.settings = { value: settings, at: Date.now() }
  return settings
}

export async function fetchCategories(force = false): Promise<Category[]> {
  if (!supabase) return []
  if (!force) {
    const cached = getCached(cache.categories)
    if (cached) return cached
  }
  const { data, error } = await supabase
    .from('categories')
    .select('id, nom, ordre')
    .order('ordre', { ascending: true })
    .order('nom', { ascending: true })
  if (error) return []
  const list = (data ?? []).map((r) => ({ id: r.id as string, name: r.nom as string, order: r.ordre as number }))
  cache.categories = { value: list, at: Date.now() }
  return list
}

export async function fetchPublicOutfits(force = false): Promise<Outfit[]> {
  if (!force) {
    const cached = getCached(cache.outfits)
    if (cached) return cached
  }
  const client = requireSupabase()
  const { data, error } = await client
    .from('outfits')
    .select('id, reference, nom, categorie, description, prix, devise, tailles, photo_couverture, video_url, ordre, publie, outfit_variants(id, outfit_id, nom, code_hex, photo, ordre, publie)')
    .eq('publie', true)
    .order('ordre', { ascending: true })
  if (error) throw new Error(error.message)
  const outfits = ((data ?? []) as DbOutfit[])
    .map(mapOutfit)
    .map((o) => ({ ...o, variants: o.variants.filter((v) => v.published) }))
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
    .select('id, reference, nom, categorie, description, prix, devise, tailles, photo_couverture, video_url, ordre, publie, outfit_variants(id, outfit_id, nom, code_hex, photo, ordre, publie)')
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
    .select('id, titre, tissu, description, photo_path, photos, video_url, prenom_affiche, client_promo, client_note, date_creation, publie')
    .eq('publie', true)
    .order('date_creation', { ascending: false })
  if (error) throw new Error(error.message)
  const creations = ((data ?? []) as DbCreation[]).map(mapCreation)
  cache.creations = { value: creations, at: Date.now() }
  return creations
}

export async function fetchPublicCreationById(id: string): Promise<Creation | null> {
  const cached = getCached(cache.creations)
  if (cached) {
    const found = cached.find((c) => c.id === id)
    if (found) return found
  }
  const client = requireSupabase()
  const { data, error } = await client
    .from('creations')
    .select('id, titre, tissu, description, photo_path, photos, video_url, prenom_affiche, client_promo, client_note, date_creation, publie')
    .eq('id', id)
    .eq('publie', true)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data ? mapCreation(data as DbCreation) : null
}

export async function fetchPublicVideos(force = false): Promise<VideoItem[]> {
  if (!force) {
    const cached = getCached(cache.videos)
    if (cached) return cached
  }
  const client = requireSupabase()
  const { data, error } = await client
    .from('videos')
    .select('id, slug, titre, description, url_externe, ordre, publie')
    .eq('publie', true)
    .order('ordre', { ascending: true })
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
    .select('id, slug, titre, description, url_externe, ordre, publie')
    .eq('slug', slug)
    .eq('publie', true)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data ? mapVideo(data as DbVideo) : null
}

// -----------------------------------------------------------------------------
// RPC publiques (formulaire de mesures privé)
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
  const { data, error } = await client.rpc('submit_measurements', { p_token: token, p_values: values })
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
  } catch { return {} }
}

export function saveDraft(token: string, values: Record<string, string>) {
  try { localStorage.setItem(DRAFT_PREFIX + token, JSON.stringify(values)) } catch { /* ignore */ }
}

// -----------------------------------------------------------------------------
// Auth Admin
// -----------------------------------------------------------------------------
export async function getAdminRole(): Promise<AdminRole | null> {
  if (!supabase) return null
  const { data: sessionData } = await supabase.auth.getSession()
  if (!sessionData.session) return null
  const { data, error } = await supabase
    .from('admins')
    .select('role')
    .eq('user_id', sessionData.session.user.id)
    .maybeSingle()
  if (!error && data && (data.role === 'super_admin' || data.role === 'admin')) {
    return data.role as AdminRole
  }
  // Repli si la colonne role n'a pas encore été ajoutée via SQL
  const { data: ok } = await supabase.rpc('is_admin')
  return ok === true ? 'admin' : null
}

export async function checkIsAdmin(): Promise<boolean> {
  return (await getAdminRole()) !== null
}

export async function signInAdmin(email: string, password: string): Promise<AdminRole> {
  const client = requireSupabase()
  const { error } = await client.auth.signInWithPassword({ email: email.trim(), password })
  if (error) throw new Error('Identifiants invalides.')
  const role = await getAdminRole()
  if (!role) {
    await client.auth.signOut()
    throw new Error('Ce compte n’est pas autorisé à accéder à cet espace.')
  }
  return role
}

export async function signOutAdmin(): Promise<void> {
  if (supabase) await supabase.auth.signOut()
}

// -----------------------------------------------------------------------------
// Admin — Catégories
// -----------------------------------------------------------------------------
export async function addCategoryAdmin(name: string, order: number): Promise<Category> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('categories')
    .insert({ nom: name.trim(), ordre: order })
    .select('id, nom, ordre')
    .single()
  if (error) throw new Error(error.message)
  clearPublicCache('categories')
  return { id: data.id as string, name: data.nom as string, order: data.ordre as number }
}

export async function renameCategoryAdmin(id: string, oldName: string, newName: string): Promise<void> {
  const clean = newName.trim()
  if (!clean) throw new Error('Le nom de la catégorie est requis.')
  const client = requireSupabase()
  const { error } = await client.from('categories').update({ nom: clean }).eq('id', id)
  if (error) throw new Error(error.message)
  if (oldName && oldName !== clean) {
    await client.from('outfits').update({ categorie: clean }).eq('categorie', oldName)
  }
  clearPublicCache('categories')
  clearPublicCache('outfits')
}

export async function deleteCategoryAdmin(id: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('categories').delete().eq('id', id)
  if (error) throw new Error(error.message)
  clearPublicCache('categories')
}

// -----------------------------------------------------------------------------
// Admin — Collection & Références
// -----------------------------------------------------------------------------
export async function fetchAllOutfitsAdmin(): Promise<Outfit[]> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('outfits')
    .select('id, reference, nom, categorie, description, prix, devise, tailles, photo_couverture, video_url, ordre, publie, outfit_variants(id, outfit_id, nom, code_hex, photo, ordre, publie)')
    .order('ordre', { ascending: true })
  if (error) throw new Error(error.message)
  return ((data ?? []) as DbOutfit[]).map(mapOutfit)
}

export async function saveOutfitAdmin(
  outfit: Omit<Outfit, 'id' | 'variants'> & {
    id?: string
    variants: Array<Omit<OutfitVariant, 'id' | 'outfitId'> & { id?: string }>
  },
  removedPhotoUrls: string[] = [],
): Promise<void> {
  const client = requireSupabase()
  const firstPhoto = outfit.variants[0]?.photo || outfit.coverPhoto || ''
  const payload = {
    reference: outfit.reference || generateLocalRef(),
    nom: outfit.name,
    categorie: outfit.category,
    description: outfit.description,
    prix: outfit.price,
    devise: outfit.currency,
    tailles: outfit.sizes,
    photo_couverture: firstPhoto,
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

  const { data: existingRows } = await client
    .from('outfit_variants')
    .select('id, photo')
    .eq('outfit_id', outfitId)
  const keptIds = new Set(outfit.variants.map((v) => v.id).filter(Boolean))
  const toDelete = (existingRows ?? []).filter((r) => !keptIds.has(r.id))
  if (toDelete.length > 0) {
    await client.from('outfit_variants').delete().in('id', toDelete.map((r) => r.id))
    for (const row of toDelete) removedPhotoUrls.push(row.photo as string)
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

  const stillUsed = new Set([firstPhoto, outfit.videoUrl, ...outfit.variants.map((v) => v.photo)].filter(Boolean))
  for (const url of removedPhotoUrls) {
    if (!stillUsed.has(url)) await removeStorageFile('outfits', extractOutfitStoragePath(url))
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
// Admin — Réalisations clients
// -----------------------------------------------------------------------------
export async function fetchAllCreationsAdmin(): Promise<Creation[]> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('creations')
    .select('id, titre, tissu, description, photo_path, photos, video_url, prenom_affiche, client_promo, client_note, date_creation, publie')
    .order('date_creation', { ascending: false })
  if (error) throw new Error(error.message)
  return ((data ?? []) as DbCreation[]).map(mapCreation)
}

export async function saveCreationAdmin(
  input: Omit<Creation, 'id'> & { id?: string },
  removedUrls: string[] = [],
): Promise<void> {
  const client = requireSupabase()
  const payload = {
    titre: input.title,
    tissu: input.fabric,
    description: input.description,
    photo_path: input.photos[0]?.url ?? '',
    photos: input.photos.slice(0, 5),
    video_url: input.videoUrl,
    prenom_affiche: input.clientName,
    client_promo: input.clientPromo,
    client_note: input.clientNote,
    date_creation: input.date,
    publie: input.published,
  }
  const { error } = input.id
    ? await client.from('creations').update(payload).eq('id', input.id)
    : await client.from('creations').insert(payload)
  if (error) throw new Error(error.message)

  const stillUsed = new Set([input.videoUrl, ...input.photos.map((p) => p.url)].filter(Boolean))
  for (const url of removedUrls) {
    if (!stillUsed.has(url)) {
      await removeStorageFile('realisation-photos', extractStoragePath(url, 'realisation-photos'))
    }
  }
  clearPublicCache('creations')
}

export async function deleteCreationAdmin(creation: Creation): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('creations').delete().eq('id', creation.id)
  if (error) throw new Error(error.message)
  const paths = new Set(
    [creation.videoUrl, ...creation.photos.map((p) => p.url)]
      .filter(Boolean)
      .map((u) => extractStoragePath(u, 'realisation-photos'))
      .filter((p): p is string => Boolean(p)),
  )
  for (const p of paths) await removeStorageFile('realisation-photos', p)
  clearPublicCache('creations')
}

// -----------------------------------------------------------------------------
// Admin — Vidéos (slug auto-généré, sans couverture)
// -----------------------------------------------------------------------------
export async function fetchAllVideosAdmin(): Promise<VideoItem[]> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('videos')
    .select('id, slug, titre, description, url_externe, ordre, publie')
    .order('ordre', { ascending: true })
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
    ordre: video.order,
    publie: video.published,
  }
  const { error } = video.id
    ? await client.from('videos').update(payload).eq('id', video.id)
    : await client.from('videos').insert(payload)
  if (error) throw new Error(error.message)
  clearPublicCache('videos')
}

export async function updateVideoOrderAdmin(id: string, order: number): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('videos').update({ ordre: order }).eq('id', id)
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
  await removeStorageFile('outfits', extractOutfitStoragePath(video.url))
  clearPublicCache('videos')
}

// -----------------------------------------------------------------------------
// Admin — Mes formats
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
  const payload = { name: format.name, garment: format.garment, fields: format.fields, custom: format.custom }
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
// Admin — Tickets & Mesures
// -----------------------------------------------------------------------------
interface DbTicketRow {
  id: string; jeton: string; client: string; contact: string; sexe: string
  type_vetement: GarmentType; format_id: string | null; format_name: string
  fields: MeasureDef[]; statut: TicketStatus; expiration: string; date_envoi: string | null; created_at: string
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
  client: string; contact: string; sexe: string; garment: GarmentType
  formatId: string | null; formatName: string; fields: MeasureDef[]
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
    .upsert({ ticket_id: ticketId, reelles: real, updated_at: new Date().toISOString() }, { onConflict: 'ticket_id' })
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
// Admin — Carnet de clientes & mesures
// -----------------------------------------------------------------------------
export async function fetchClientsAdmin(): Promise<ClientRecord[]> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('clients')
    .select('id, nom, contact, sexe, notes, measurements, created_at, updated_at')
    .order('updated_at', { ascending: false })
  if (error) throw new Error(error.message)
  return (data ?? []).map((row) => ({
    id: row.id as string,
    name: row.nom as string,
    contact: (row.contact as string) ?? '',
    sexe: (row.sexe as string) || 'Femme',
    notes: (row.notes as string) ?? '',
    measurements: Array.isArray(row.measurements) ? (row.measurements as ClientMeasureEntry[]) : [],
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  }))
}

export async function saveClientAdmin(input: {
  id?: string
  name: string
  contact: string
  sexe: string
  notes: string
  measurements: ClientMeasureEntry[]
}): Promise<ClientRecord> {
  const client = requireSupabase()
  const payload = {
    nom: input.name.trim(),
    contact: input.contact.trim(),
    sexe: input.sexe,
    notes: input.notes.trim(),
    measurements: input.measurements,
    updated_at: new Date().toISOString(),
  }
  const query = input.id
    ? client.from('clients').update(payload).eq('id', input.id)
    : client.from('clients').insert(payload)
  const { data, error } = await query
    .select('id, nom, contact, sexe, notes, measurements, created_at, updated_at')
    .single()
  if (error) throw new Error(error.message)
  return {
    id: data.id as string,
    name: data.nom as string,
    contact: (data.contact as string) ?? '',
    sexe: (data.sexe as string) || 'Femme',
    notes: (data.notes as string) ?? '',
    measurements: Array.isArray(data.measurements) ? (data.measurements as ClientMeasureEntry[]) : [],
    createdAt: data.created_at as string,
    updatedAt: data.updated_at as string,
  }
}

export async function deleteClientAdmin(id: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('clients').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

// -----------------------------------------------------------------------------
// Suivi de visites (anonyme) & Stats Super Admin
// -----------------------------------------------------------------------------
export function trackVisit(path: string): void {
  if (!supabase) return
  if (path.startsWith('/admin') || path.startsWith('/super-admin') || path.startsWith('/mesure')) return
  const key = `fo_visited:${path}`
  try {
    if (sessionStorage.getItem(key) === '1') return
    sessionStorage.setItem(key, '1')
  } catch { /* ignore */ }
  const device = window.matchMedia('(max-width: 768px)').matches ? 'mobile' : 'desktop'
  void supabase.rpc('track_visit', { p_path: path, p_device: device }).then(() => {}, () => {})
}

export async function fetchSuperAdminStats(): Promise<SuperAdminStats> {
  const client = requireSupabase()
  const { data, error } = await client.rpc('get_super_admin_stats')
  if (error) throw new Error(error.message)
  return data as SuperAdminStats
}

// -----------------------------------------------------------------------------
// Admin — Réglages
// -----------------------------------------------------------------------------
export async function saveSettingsAdmin(settings: Settings): Promise<void> {
  const client = requireSupabase()
  const { error } = await client
    .from('settings')
    .upsert(
      {
        id: true,
        phone: settings.phone.trim(),
        whatsapp: settings.whatsapp.trim(),
        email: settings.email.trim(),
        facebook: settings.facebook.trim(),
        instagram: settings.instagram.trim(),
        tiktok: settings.tiktok.trim(),
        youtube: settings.youtube.trim(),
        a_propos: settings.about.trim(),
        pro_journey: settings.proJourney.trim(),
        social_journey: settings.socialJourney.trim(),
        assistant_enabled: settings.assistantEnabled,
        assistant_welcome: settings.assistantWelcome.trim(),
        assistant_extra_info: settings.assistantExtraInfo.trim(),
        assistant_restrictions: settings.assistantRestrictions.trim(),
      },
      { onConflict: 'id' },
    )
  if (error) throw new Error(error.message)
  clearPublicCache('settings')
  recordAudit('settings_updated', 'reglages', 'Réglages du site mis à jour')
}

// -----------------------------------------------------------------------------
// Sécurité : Code PIN à 6 chiffres & Journal d’audit (lecture seule)
// -----------------------------------------------------------------------------
export interface PinResult {
  ok: boolean
  locked?: boolean
  lockedUntil?: string | null
  remainingAttempts?: number
  needsSetup?: boolean
  error?: string
}

export interface AuditLogEntry {
  id: string
  createdAt: string
  actorEmail: string
  actorRole: string
  action: string
  targetType: string
  targetLabel: string
  details: Record<string, unknown>
}

export async function getCurrentUserId(): Promise<string | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session?.user.id ?? null
}

export async function hasAdminPin(): Promise<boolean> {
  const client = requireSupabase()
  const { data, error } = await client.rpc('has_admin_pin')
  if (error) throw new Error(error.message)
  return data === true
}

export async function setAdminPin(pin: string): Promise<PinResult> {
  const client = requireSupabase()
  const { data, error } = await client.rpc('set_admin_pin', { p_pin: pin })
  if (error) throw new Error(error.message)
  return (data ?? { ok: false, error: 'Réponse invalide.' }) as PinResult
}

export async function verifyAdminPin(pin: string): Promise<PinResult> {
  const client = requireSupabase()
  const { data, error } = await client.rpc('verify_admin_pin', { p_pin: pin })
  if (error) throw new Error(error.message)
  return (data ?? { ok: false, error: 'Réponse invalide.' }) as PinResult
}

export async function changeAdminPin(oldPin: string, newPin: string): Promise<PinResult> {
  const client = requireSupabase()
  const { data, error } = await client.rpc('change_admin_pin', {
    p_old_pin: oldPin,
    p_new_pin: newPin,
  })
  if (error) throw new Error(error.message)
  return (data ?? { ok: false, error: 'Réponse invalide.' }) as PinResult
}

export function recordAudit(
  action: string,
  targetType = '',
  targetLabel = '',
  details: Record<string, unknown> = {},
): void {
  if (!supabase) return
  void supabase
    .rpc('log_audit_event', {
      p_action: action,
      p_target_type: targetType,
      p_target_label: targetLabel,
      p_details: details,
    })
    .then(() => {}, () => {})
}

export async function fetchAuditLogs(limit = 100): Promise<AuditLogEntry[]> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('audit_logs')
    .select('id, created_at, actor_email, actor_role, action, target_type, target_label, details')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw new Error(error.message)
  return (data ?? []).map((row) => ({
    id: row.id as string,
    createdAt: row.created_at as string,
    actorEmail: (row.actor_email as string) ?? '',
    actorRole: (row.actor_role as string) ?? '',
    action: row.action as string,
    targetType: (row.target_type as string) ?? '',
    targetLabel: (row.target_label as string) ?? '',
    details: (row.details as Record<string, unknown>) ?? {},
  }))
}
