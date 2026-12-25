export function formatPrice(price: number | null, currency: string) {
  if (price === null || !Number.isFinite(price)) return 'Prix à définir'
  return `${new Intl.NumberFormat('fr-FR').format(price)} ${currency}`
}

/** Formate une date ISO YYYY-MM-DD sans décalage de fuseau horaire. */
export function formatLocalDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—'
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/)
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(dateStr)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('fr-FR')
}
