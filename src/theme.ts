/** Charte graphique unique & métadonnées de marque de FamousOutfits. */
export type ThemeMode = 'light' | 'dark' | 'mechide'

export const THEME_STORAGE_KEY = 'famousoutfits_theme'

export const THEME_META: Record<
  ThemeMode,
  { id: ThemeMode; label: string; shortLabel: string; description: string; themeColor: string; swatch: string }
> = {
  light: {
    id: 'light',
    label: 'Clair',
    shortLabel: 'Clair',
    description: 'Ivoire & framboise d’atelier',
    themeColor: '#FBF6F1',
    swatch: '#A11D55',
  },
  dark: {
    id: 'dark',
    label: 'Sombre',
    shortLabel: 'Sombre',
    description: 'Velours nuit & prune rosé',
    themeColor: '#170A10',
    swatch: '#3A1426',
  },
  mechide: {
    id: 'mechide',
    label: 'Mechide',
    shortLabel: 'Mechide',
    description: 'Rose d’amour & or rosé',
    themeColor: '#FFF0F5',
    swatch: '#AD215E',
  },
}

export const THEME_ORDER: ThemeMode[] = ['light', 'dark', 'mechide']

export const theme = {
  brand: {
    name: 'FamousOutfits',
    tagline: 'L’élégance sur mesure',
    designer: 'FASSINOU Mechide Georgine Agossi',
    role: 'Styliste modéliste en formation',
    heroPhoto: '/images/mechide.jpg',
    assistantName: 'Agossi',
    assistantAvatar: '/images/agossi-avatar.jpg',
  },
  fonts: {
    display: "'Cormorant Garamond', Georgia, serif",
    body: "'Manrope', system-ui, sans-serif",
  },
} as const

export function safeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null
  } catch {
    return null
  }
}

export const waLink = (phone: string, text: string) => {
  const digits = phone.replace(/[^0-9]/g, '')
  if (!digits) return `https://wa.me/?text=${encodeURIComponent(text)}`
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}
