import { jsPDF } from 'jspdf'
import { GARMENT_LABELS } from '../config/measures'
import type { Ticket } from './store'

/** PDF prêt pour l'atelier : colonne « Déclaré » et colonne vide « Réel ». */
export function downloadTicketPdf(ticket: Ticket) {
  const doc = new jsPDF()
  const measures = ticket.fields ?? []
  doc.setFont('helvetica', 'bold'); doc.setFontSize(18)
  doc.text('FamousOutfits — Fiche de mesures', 14, 18)
  doc.setFontSize(11); doc.setFont('helvetica', 'normal')
  doc.text(`Client : ${ticket.client}`, 14, 28)
  doc.text(`Sexe : ${ticket.sexe || 'Non précisé'}`, 14, 35)
  doc.text(`Contact : ${ticket.contact}`, 14, 42)
  doc.text(`Création : ${GARMENT_LABELS[ticket.garment] || ticket.formatName}`, 14, 49)
  doc.text(`Format : ${ticket.formatName || 'Mesures personnalisées'}`, 14, 56)
  doc.text(`Envoyé le : ${ticket.submittedAt ? new Date(ticket.submittedAt).toLocaleDateString('fr-FR') : '—'}`, 14, 63)
  doc.text('Toutes les mesures sont en centimètres (cm).', 14, 70)

  let y = 82
  doc.setFillColor(138, 59, 92); doc.rect(14, y - 6, 182, 9, 'F')
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold')
  doc.text('Mesure', 17, y); doc.text('Déclaré (client)', 95, y); doc.text('Réel (atelier)', 155, y)
  doc.setTextColor(0, 0, 0); y += 10

  measures.forEach((measure, index) => {
    if (y > 275) { doc.addPage(); y = 18 }
    if (index % 2 === 0) { doc.setFillColor(248, 238, 233); doc.rect(14, y - 5, 182, 8, 'F') }
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10)
    doc.text(measure.label, 17, y, { maxWidth: 70 })
    doc.text(ticket.declared[measure.id] ? `${ticket.declared[measure.id]} cm` : '—', 95, y)
    doc.text(ticket.real[measure.id] ? `${ticket.real[measure.id]} cm` : '', 155, y)
    y += 8
  })

  y += 6
  doc.setFontSize(9); doc.setTextColor(124, 107, 117)
  doc.text('Colonne « Réel » : à remplir par le tailleur après contrôle, ou sur le PDF imprimé.', 14, y)
  doc.text('Document généré par FamousOutfits — le lien de mesure expire après envoi.', 14, y + 6)
  doc.save(`mesures-${ticket.client.replace(/\s+/g, '-')}.pdf`)
}
