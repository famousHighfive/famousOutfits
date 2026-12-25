/**
 * Couche de données de la démo.
 * Les données restent dans localStorage tant que Supabase n'est pas branché.
 * Les images téléversées dans l'admin sont compressées puis stockées en data URL en démo.
 */
import { GARMENT_LABELS, MEASURES_BY_GARMENT, type GarmentType, type MeasureDef } from '../config/measures'

export interface ProductColor { id: string; name: string; hex: string; photo: string; order: number; published: boolean }
export interface OutfitVariant {
  id: string
  name: string
  hex?: string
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
export interface Creation { id: string; title: string; fabric: string; description: string; photo: string; clientName: string | null; agreementDate: string | null; date: string; published: boolean }
export interface VideoItem { id: string; slug: string; title: string; description: string; url: string; published: boolean }
export type TicketStatus = 'cree' | 'rempli' | 'verifie'
export interface Ticket {
  token: string; client: string; contact: string; garment: GarmentType
  sexe: string; formatId: string; formatName: string; fields: MeasureDef[]
  status: TicketStatus; createdAt: string; expiresAt: string; submittedAt: string | null
  declared: Record<string, string>; real: Record<string, string>
}
export interface Settings { whatsapp: string; instagram: string; tiktok: string; youtube: string; about: string }
export interface DB {
  colors: ProductColor[] // ancien modèle, conservé pour migration
  outfits: Outfit[]
  measurementFormats: MeasurementFormat[]
  creations: Creation[]
  videos: VideoItem[]
  tickets: Ticket[]
  settings: Settings
}

const KEY = 'famousoutfits_db_v2'
const LEGACY_KEY = 'famousoutfits_db_v1'
const DRAFT = 'famousoutfits_draft_'

const DEFAULT_FORMATS: MeasurementFormat[] = (Object.keys(GARMENT_LABELS) as GarmentType[]).map((garment) => ({
  id: `format-${garment}`,
  name: GARMENT_LABELS[garment],
  garment,
  fields: MEASURES_BY_GARMENT[garment],
  custom: false,
}))

const seed: DB = {
  colors: [],
  measurementFormats: DEFAULT_FORMATS,
  outfits: [
    {
      id: 'top-demo', name: 'Top — modèle démo', category: 'Hauts',
      description: 'Même coupe, plusieurs tissus. Description provisoire à remplacer par celle de l’atelier.',
      price: null, currency: 'FCFA', sizes: ['XS', 'S', 'M', 'L', 'XL'], coverPhoto: '/images/top-terracotta.jpg', order: 1, published: true,
      variants: [
        { id: 'top-terracotta', name: 'Terracotta uni', hex: '#C2410C', photo: '/images/top-terracotta.jpg', order: 1, published: true },
        { id: 'top-emeraude', name: 'Émeraude uni', hex: '#047857', photo: '/images/top-emeraude.jpg', order: 2, published: true },
        { id: 'top-wax', name: 'Wax orange & turquoise', hex: '#0F766E', photo: '/images/top-wax.jpg', order: 3, published: true },
      ],
    },
    {
      id: 'short-demo', name: 'Short — modèle démo', category: 'Shorts',
      description: 'Short de démonstration. Texte provisoire, prix et tailles à confirmer par l’atelier.',
      price: null, currency: 'FCFA', sizes: ['XS', 'S', 'M', 'L'], coverPhoto: '/images/short-demo.jpg', order: 2, published: true,
      variants: [{ id: 'short-wax', name: 'Wax orange', hex: '#C2410C', photo: '/images/short-demo.jpg', order: 1, published: true }],
    },
    {
      id: 'petit-sac-demo', name: 'Petit sac — modèle démo', category: 'Petits sacs',
      description: 'Petit sac en wax, modèle de démonstration. Description provisoire à personnaliser.',
      price: null, currency: 'FCFA', sizes: ['Unique'], coverPhoto: '/images/petit-sac-demo.jpg', order: 3, published: true,
      variants: [{ id: 'sac-wax', name: 'Wax orange & turquoise', hex: '#0F766E', photo: '/images/petit-sac-demo.jpg', order: 1, published: true }],
    },
    {
      id: 'culotte-demo', name: 'Culotte baddie — modèle démo', category: 'Culottes baddies',
      description: 'Culotte baddie large, modèle de démonstration. Texte provisoire à remplacer.',
      price: null, currency: 'FCFA', sizes: ['XS', 'S', 'M', 'L', 'XL'], coverPhoto: '/images/culotte-baddie-demo.jpg', order: 4, published: true,
      variants: [{ id: 'culotte-emeraude', name: 'Vert émeraude', hex: '#047857', photo: '/images/culotte-baddie-demo.jpg', order: 1, published: true }],
    },
  ],
  creations: [
    { id: 'r1', title: 'Robe wax orange & turquoise', fabric: 'Wax — texte provisoire', description: 'Modèle cousu pour une cliente. Texte provisoire à remplacer par la description réelle.', photo: '/images/creation-1.jpg', clientName: null, agreementDate: null, date: '2026-11-20', published: false },
    { id: 'r2', title: 'Ensemble deux pièces émeraude', fabric: 'Tissu uni — texte provisoire', description: 'Ensemble haut + jupe. Texte provisoire à remplacer.', photo: '/images/creation-2.jpg', clientName: null, agreementDate: null, date: '2026-10-05', published: false },
    { id: 'r3', title: 'Boubou bleu royal brodé or', fabric: 'Bazin brodé — texte provisoire', description: 'Grand boubou brodé. Texte provisoire à remplacer.', photo: '/images/creation-3.jpg', clientName: null, agreementDate: null, date: '2026-09-12', published: false },
  ],
  videos: [
    { id: 'v1', slug: 'coupe-du-top', title: 'La coupe du top, étape par étape', description: 'Démonstration de coupe — vidéo provisoire (lien YouTube de démonstration).', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', published: true },
    { id: 'v2', slug: 'prise-de-mesures', title: 'Bien prendre ses mesures', description: 'Guide vidéo pour remplir le formulaire de mesures — vidéo provisoire.', url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', published: true },
    { id: 'v3', slug: 'dans-latelier', title: 'Dans l\'atelier', description: 'Un aperçu du travail à l\'atelier — vidéo provisoire.', url: 'https://www.youtube.com/watch?v=9bZkp7q19f0', published: true },
  ],
  tickets: [],
  settings: {
    whatsapp: '22997000000', instagram: 'https://instagram.com/', tiktok: 'https://tiktok.com/', youtube: 'https://youtube.com/',
    about: 'Texte provisoire — à remplacer par la présentation réelle de FASSINOU Mechide Georgine Agossa, styliste modéliste en formation. Son parcours, ses inspirations et ses contacts seront ajoutés ici.',
  },
}

function normalize(input: Partial<DB> & { colors?: ProductColor[] }): DB {
  const hasOutfits = Object.prototype.hasOwnProperty.call(input, 'outfits')
  let outfits = hasOutfits && Array.isArray(input.outfits) ? input.outfits! : []
  if (!hasOutfits && Array.isArray(input.colors) && input.colors.length > 0) {
    // Migration de l'ancienne collection : un top avec toutes ses anciennes couleurs.
    outfits = [{
      id: 'top-demo', name: 'Top — modèle démo', category: 'Hauts',
      description: 'Même coupe, plusieurs tissus. Description provisoire à remplacer par celle de l’atelier.',
      price: null, currency: 'FCFA', sizes: ['XS', 'S', 'M', 'L', 'XL'],
      coverPhoto: input.colors[0]?.photo ?? '/images/top-model.jpg', order: 1, published: true,
      variants: input.colors.map((color, index) => ({ id: color.id, name: color.name, hex: color.hex, photo: color.photo, order: index + 1, published: color.published })),
    }]
  }
  if (!hasOutfits && outfits.length === 0) outfits = seed.outfits
  const hasFormats = Object.prototype.hasOwnProperty.call(input, 'measurementFormats')
  const measurementFormats = hasFormats && Array.isArray(input.measurementFormats) ? input.measurementFormats! : DEFAULT_FORMATS
  const tickets = Array.isArray(input.tickets) ? input.tickets.map((ticket) => ({
    ...ticket,
    sexe: ticket.sexe || 'Non précisé',
    formatId: ticket.formatId || `format-${ticket.garment}`,
    formatName: ticket.formatName || GARMENT_LABELS[ticket.garment] || 'Mesures personnalisées',
    fields: Array.isArray(ticket.fields) && ticket.fields.length > 0 ? ticket.fields : (MEASURES_BY_GARMENT[ticket.garment] || []),
  })) : seed.tickets
  return {
    colors: Array.isArray(input.colors) ? input.colors : [],
    outfits,
    measurementFormats,
    creations: Array.isArray(input.creations) ? input.creations : seed.creations,
    videos: Array.isArray(input.videos) ? input.videos : seed.videos,
    tickets,
    settings: { ...seed.settings, ...(input.settings ?? {}) },
  }
}

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY)
    if (raw) {
      const db = normalize(JSON.parse(raw))
      localStorage.setItem(KEY, JSON.stringify(db))
      return db
    }
  } catch { /* données illisibles : repartir de la démo */ }
  const db = normalize(seed)
  localStorage.setItem(KEY, JSON.stringify(db))
  return db
}
function save(db: DB) { localStorage.setItem(KEY, JSON.stringify(db)) }

export const store = {
  get outfits() { return load().outfits.filter((o) => o.published).sort((a, b) => a.order - b.order) },
  get allOutfits() { return load().outfits },
  get measurementFormats() { return load().measurementFormats },
  // Anciens getters conservés pour ne pas casser les contenus déjà enregistrés.
  get colors() { return load().colors.filter((c) => c.published).sort((a, b) => a.order - b.order) },
  get allColors() { return load().colors },
  get creations() { return load().creations.filter((c) => c.published && Boolean(c.agreementDate)) },
  get allCreations() { return load().creations },
  get videos() { return load().videos.filter((v) => v.published) },
  get allVideos() { return load().videos },
  get tickets() { return load().tickets },
  get settings() { return load().settings },
  update(fn: (db: DB) => void) { const db = load(); fn(db); save(db) },
  getTicket(token: string): Ticket | null {
    const t = load().tickets.find((x) => x.token === token)
    if (!t || t.status !== 'cree' || new Date(t.expiresAt) < new Date()) return null
    return t
  },
  getTicketAny(token: string) { return load().tickets.find((x) => x.token === token) ?? null },
  submitTicket(token: string, values: Record<string, string>) {
    this.update((db) => {
      const t = db.tickets.find((x) => x.token === token)
      if (!t) return
      t.declared = values; t.status = 'rempli'; t.submittedAt = new Date().toISOString()
    })
    localStorage.removeItem(DRAFT + token)
  },
  draft(token: string) { try { return JSON.parse(localStorage.getItem(DRAFT + token) || '{}') } catch { return {} } },
  saveDraft(token: string, v: Record<string, string>) { localStorage.setItem(DRAFT + token, JSON.stringify(v)) },
}

export function genToken(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
}
export const isAdmin = () => localStorage.getItem('famousoutfits_admin') === '1'
export const ADMIN_USER = 'admin'
export const ADMIN_PASS = 'famous2026'
