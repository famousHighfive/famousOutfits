import { jsPDF } from 'jspdf'
import { GARMENT_LABELS } from '../config/measures'
import type { MeasureDef } from '../config/measures'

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

function safeFileName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'client'
}

function formatShortDate(iso: string | null): string {
  if (!iso) return '-'
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleDateString('fr-FR')
}

/** PDF prêt pour l'atelier : colonne « Déclaré » et colonne « Réel ». */
export function downloadTicketPdf(ticket: PdfTicketData) {
  const doc = new jsPDF()
  const measures = ticket.fields ?? []

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.text('FamousOutfits - Fiche de mesures', 14, 18)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  let y = 28
  doc.text(`Client : ${ticket.client}`, 14, y); y += 7
  doc.text(`Sexe : ${ticket.sexe || 'Non précisé'}`, 14, y); y += 7
  if (ticket.contact) {
    doc.text(`Contact : ${ticket.contact}`, 14, y); y += 7
  }
  doc.text(`Création : ${GARMENT_LABELS[ticket.garment] || ticket.formatName}`, 14, y); y += 7
  doc.text(`Format : ${ticket.formatName || 'Mesures personnalisées'}`, 14, y); y += 7
  doc.text(`Envoyé le : ${formatShortDate(ticket.submittedAt)}`, 14, y); y += 7
  doc.text('Toutes les mesures sont en centimètres (cm).', 14, y); y += 12

  const drawHeader = () => {
    doc.setFillColor(138, 59, 92)
    doc.rect(14, y - 6, 182, 9, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.text('Mesure', 17, y)
    doc.text('Déclaré (client)', 95, y)
    doc.text('Réel (atelier)', 155, y)
    doc.setTextColor(38, 28, 37)
    y += 9
  }

  drawHeader()

  measures.forEach((measure, index) => {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    const lines = doc.splitTextToSize(measure.label, 72) as string[]
    const rowHeight = Math.max(8, lines.length * 5.2 + 2.5)

    if (y + rowHeight > 278) {
      doc.addPage()
      y = 20
      drawHeader()
    }

    if (index % 2 === 0) {
      doc.setFillColor(248, 238, 233)
      doc.rect(14, y - 5, 182, rowHeight, 'F')
    }

    doc.text(lines, 17, y)
    doc.text(ticket.declared[measure.id] ? `${ticket.declared[measure.id]} cm` : '-', 95, y)
    doc.text(ticket.real?.[measure.id] ? `${ticket.real[measure.id]} cm` : '', 155, y)
    y += rowHeight
  })

  y += 6
  if (y + 16 > 285) {
    doc.addPage()
    y = 20
  }
  doc.setFontSize(9)
  doc.setTextColor(101, 83, 94)
  doc.text('Colonne « Réel » : à remplir par le tailleur après contrôle, ou sur le PDF imprimé.', 14, y)
  doc.text('Document généré par FamousOutfits - le lien privé expire après envoi.', 14, y + 6)
  doc.save(`mesures-${safeFileName(ticket.client)}.pdf`)
}
