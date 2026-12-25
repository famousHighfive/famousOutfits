export function formatPrice(price: number | null, currency: string) {
  if (price === null || !Number.isFinite(price)) return 'Prix à définir'
  return `${new Intl.NumberFormat('fr-FR').format(price)} ${currency}`
}
