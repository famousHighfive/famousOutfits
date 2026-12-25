/** Charte graphique unique de FamousOutfits. */
export const theme = {
  brand: {
    name: 'FamousOutfits',
    tagline: 'L’élégance sur mesure',
    designer: 'FASSINOU Mechide Georgine Agossa',
    role: 'Styliste modéliste en formation',
  },
  colors: {
    ivory: '#FFFBF8',
    cream: '#F8EEE9',
    ink: '#261C25',
    muted: '#7C6B75',
    terracotta: '#8A3B5C', // prune, accent principal
    terracottaDark: '#62283F',
    gold: '#B98A5A',
    rose: '#E8CBD2',
    sage: '#365314',
    line: '#E9DDE2',
    white: '#FFFFFF',
  },
  fonts: {
    display: "'Cormorant Garamond', Georgia, serif",
    body: "'Manrope', system-ui, sans-serif",
  },
} as const

export const waLink = (phone: string, text: string) =>
  `https://wa.me/${phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(text)}`
