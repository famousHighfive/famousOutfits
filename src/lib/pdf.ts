import { jsPDF } from 'jspdf'
import { GARMENT_LABELS, type MeasureDef } from '../config/measures'
import { formatPrice } from './format'

export interface PdfTicketData {
  client: string
  sexe: string
  contact?: string
  garment: keyof typeof GARMENT_LABELS
  formatName: string
  fields: MeasureDef[]
  submittedAt: string | null
  declared: Record<string, string>
  real?: Record<string, string>
}

export interface PdfOrderItem {
  reference: string
  name: string
  variantName: string
  size: string
  qty: number
  unitPrice: number | null
  currency: string
  description?: string
}

function safeFileName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'famousoutfits'
}

function formatShortDate(iso: string | null): string {
  if (!iso) return '-'
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleDateString('fr-FR')
}

/** PDF prêt pour l'atelier : fiche de mesures (vierge pour tailleur proche ou remplie). */
export function downloadTicketPdf(ticket: PdfTicketData) {
  const doc = new jsPDF()
  const measures = ticket.fields ?? []

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.text('FamousOutfits - Fiche de mesures', 14, 18)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  let y = 28
  doc.text(`Client(e) : ${ticket.client || 'A renseigner'}`, 14, y); y += 7
  doc.text(`Sexe : ${ticket.sexe || 'Non précise'}`, 14, y); y += 7
  if (ticket.contact) {
    doc.text(`Contact : ${ticket.contact}`, 14, y); y += 7
  }
  doc.text(`Modèle / format : ${ticket.formatName || GARMENT_LABELS[ticket.garment]}`, 14, y); y += 7
  if (ticket.submittedAt) {
    doc.text(`Envoyé le : ${formatShortDate(ticket.submittedAt)}`, 14, y); y += 7
  }
  doc.text('Unité : centimètres (cm). Mesurez sans serrer.', 14, y); y += 11

  const drawHeader = () => {
    doc.setFillColor(138, 59, 92)
    doc.rect(14, y - 6, 182, 9, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.text('Mesure demandée', 17, y)
    doc.text('Déclaré / Note', 95, y)
    doc.text('Réel (atelier)', 155, y)
    doc.setTextColor(38, 28, 37)
    y += 9
  }

  drawHeader()

  measures.forEach((measure, index) => {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    const lines = doc.splitTextToSize(measure.label, 72) as string[]
    const rowHeight = Math.max(9, lines.length * 5.2 + 3)

    if (y + rowHeight > 274) {
      doc.addPage()
      y = 20
      drawHeader()
    }
    if (index % 2 === 0) {
      doc.setFillColor(248, 238, 233)
      doc.rect(14, y - 5, 182, rowHeight, 'F')
    }
    doc.text(lines, 17, y)
    doc.text(ticket.declared[measure.id] ? `${ticket.declared[measure.id]} cm` : '________ cm', 95, y)
    doc.text(ticket.real?.[measure.id] ? `${ticket.real[measure.id]} cm` : '', 155, y)
    y += rowHeight
  })

  y += 7
  if (y + 18 > 285) { doc.addPage(); y = 20 }
  doc.setFontSize(9)
  doc.setTextColor(101, 83, 94)
  doc.text('Passez chez un tailleur près de chez vous pour noter les mesures demandées,', 14, y)
  doc.text('puis renvoyez cette fiche ou une photo à FamousOutfits (WhatsApp ou autre contact).', 14, y + 6)
  doc.save(`mesures-${safeFileName(ticket.client || ticket.formatName)}.pdf`)
}

/** PDF récapitulatif d'une commande panier avec références uniques. */
export function downloadOrderPdf(order: {
  orderRef: string
  clientName: string
  note: string
  items: PdfOrderItem[]
}) {
  const doc = new jsPDF()
  doc.setFillColor(14, 31, 51)
  doc.rect(0, 0, 210, 34, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.text('FamousOutfits', 14, 17)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text(`Récapitulatif de commande  ·  ${order.orderRef}  ·  ${new Date().toLocaleDateString('fr-FR')}`, 14, 26)

  doc.setTextColor(38, 28, 37)
  let y = 46
  if (order.clientName.trim()) {
    doc.setFont('helvetica', 'bold')
    doc.text(`Client(e) : ${order.clientName.trim()}`, 14, y)
    y += 7
  }
  if (order.note.trim()) {
    doc.setFont('helvetica', 'normal')
    const noteLines = doc.splitTextToSize(`Note : ${order.note.trim()}`, 180) as string[]
    doc.text(noteLines, 14, y)
    y += noteLines.length * 5.5 + 4
  }

  y += 2
  const drawHead = () => {
    doc.setFillColor(138, 59, 92)
    doc.rect(14, y - 6, 182, 9, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9.5)
    doc.text('Réf.', 17, y)
    doc.text('Modèle & variante', 44, y)
    doc.text('Taille', 124, y)
    doc.text('Qté', 146, y)
    doc.text('Prix', 162, y)
    doc.setTextColor(38, 28, 37)
    y += 10
  }
  drawHead()

  let hasKnownTotal = true
  let total = 0
  const currency = order.items[0]?.currency || 'FCFA'

  order.items.forEach((item, index) => {
    const label = `${item.name}${item.variantName ? ` — ${item.variantName}` : ''}`
    const lines = doc.splitTextToSize(label, 74) as string[]
    const descLines = item.description
      ? (doc.splitTextToSize(item.description.slice(0, 120), 74) as string[])
      : []
    const rowHeight = Math.max(10, (lines.length + descLines.length) * 4.8 + 4)

    if (y + rowHeight > 270) { doc.addPage(); y = 20; drawHead() }
    if (index % 2 === 0) {
      doc.setFillColor(248, 238, 233)
      doc.rect(14, y - 5, 182, rowHeight, 'F')
    }

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.text(item.reference, 17, y)
    doc.text(lines, 44, y)
    if (descLines.length > 0) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(101, 83, 94)
      doc.text(descLines, 44, y + lines.length * 4.8)
      doc.setTextColor(38, 28, 37)
    }

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9.5)
    doc.text(item.size || '-', 124, y)
    doc.text(String(item.qty), 148, y)
    if (item.unitPrice !== null) {
      const sub = item.unitPrice * item.qty
      total += sub
      doc.text(formatPrice(sub, item.currency), 162, y)
    } else {
      hasKnownTotal = false
      doc.text('A définir', 162, y)
    }
    y += rowHeight
  })

  y += 6
  if (y + 28 > 285) { doc.addPage(); y = 20 }
  doc.setDrawColor(138, 59, 92)
  doc.line(14, y, 196, y)
  y += 8
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text(
    hasKnownTotal ? `Total estimé : ${formatPrice(total, currency)}` : 'Total estimé : à confirmer avec Mechide',
    14,
    y,
  )

  y += 12
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9.5)
  doc.setTextColor(101, 83, 94)
  doc.text('Envoyez ce fichier PDF en privé à Mechide (FamousOutfits) sur WhatsApp', 14, y)
  doc.text('ou via ses réseaux pour confirmer la disponibilité, les mesures et la livraison.', 14, y + 6)
  doc.save(`commande-${safeFileName(order.orderRef)}.pdf`)
}

/** Exporte une fiche de mesures vierge (ou remplie) en image PNG prête à partager. */
export function downloadFormatImage(title: string, subtitle: string, fields: MeasureDef[], values?: Record<string, string>) {
  const width = 900
  const rowH = 56
  const headerH = 210
  const footerH = 120
  const height = headerH + fields.length * rowH + footerH

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Fond ivoire
  ctx.fillStyle = '#FFFBF8'
  ctx.fillRect(0, 0, width, height)

  // Bandeau haut
  ctx.fillStyle = '#0E1F33'
  ctx.fillRect(0, 0, width, 155)
  ctx.fillStyle = '#E8CBD2'
  ctx.font = 'bold 20px Georgia, serif'
  ctx.fillText('FAMOUSOUTFITS  ·  FICHE DE MESURES', 50, 56)
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 44px Georgia, serif'
  ctx.fillText(title.slice(0, 36), 50, 112)
  ctx.fillStyle = '#C9D6E3'
  ctx.font = '20px sans-serif'
  ctx.fillText(subtitle, 50, 142)

  let y = headerH
  fields.forEach((field, index) => {
    if (index % 2 === 0) {
      ctx.fillStyle = '#F7ECE6'
      ctx.fillRect(40, y - 36, width - 80, rowH)
    }
    ctx.fillStyle = '#1F1921'
    ctx.font = 'bold 22px sans-serif'
    ctx.fillText(field.label, 62, y)

    ctx.fillStyle = '#8A3B5C'
    ctx.font = '22px sans-serif'
    const val = values?.[field.id] ? `${values[field.id]} cm` : '____________ cm'
    ctx.textAlign = 'right'
    ctx.fillText(val, width - 62, y)
    ctx.textAlign = 'left'
    y += rowH
  })

  ctx.fillStyle = '#62535D'
  ctx.font = '19px sans-serif'
  ctx.fillText('Unité : cm — Passez chez un tailleur proche, notez vos mesures', 50, height - 62)
  ctx.fillText('puis renvoyez cette fiche à FamousOutfits.', 50, height - 34)

  const link = document.createElement('a')
  link.href = canvas.toDataURL('image/png')
  link.download = `fiche-mesures-${safeFileName(title)}.png`
  link.click()
}
