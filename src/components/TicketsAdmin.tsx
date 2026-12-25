import { useState, type FormEvent } from 'react'
import { Check, CheckCircle2, Clock3, Copy, Download, Link2, MessageCircle, Plus, Ruler, Trash2, UserRound, X } from 'lucide-react'
import { GARMENT_LABELS, type MeasureDef } from '../config/measures'
import { downloadTicketPdf } from '../lib/pdf'
import { genToken, store, type Ticket } from '../lib/store'
import { waLink } from '../theme'

const STATUS = {
  cree: { label: 'Créé', className: 'bg-amber-100 text-amber-800', icon: Clock3 },
  rempli: { label: 'Rempli', className: 'bg-blue-100 text-blue-800', icon: Ruler },
  verifie: { label: 'Vérifié', className: 'bg-green-100 text-green-800', icon: CheckCircle2 },
} as const

export default function TicketsAdmin({ refresh }: { refresh: () => void }) {
  const [client, setClient] = useState('')
  const [contact, setContact] = useState('')
  const [sexe, setSexe] = useState('Non précisé')
  const formats = store.measurementFormats
  const [formatId, setFormatId] = useState(formats[0]?.id ?? '')
  const format = formats.find((item) => item.id === formatId) ?? formats[0]
  const [selectedIds, setSelectedIds] = useState<string[]>(() => format?.fields.map((field) => field.id) ?? [])
  const [extraFields, setExtraFields] = useState<MeasureDef[]>([])
  const [customLabel, setCustomLabel] = useState('')
  const [customZone, setCustomZone] = useState<'haut' | 'bas'>('bas')
  const [createdLink, setCreatedLink] = useState('')
  const [createdClient, setCreatedClient] = useState('')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const tickets = store.tickets
  const settings = store.settings

  const chooseFormat = (id: string) => {
    const next = formats.find((item) => item.id === id)
    setFormatId(id); setSelectedIds(next?.fields.map((field) => field.id) ?? []); setExtraFields([]); setError('')
  }
  const toggleField = (id: string) => setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  const addCustomField = () => {
    const label = customLabel.trim()
    if (!label) return
    setExtraFields((current) => [...current, { id: `ticket-${crypto.randomUUID()}`, label, hint: 'Mesure en centimètres.', zone: customZone }])
    setCustomLabel('')
  }
  const selectedFields = [...(format?.fields.filter((field) => selectedIds.includes(field.id)) ?? []), ...extraFields]

  const create = (event: FormEvent) => {
    event.preventDefault()
    if (!client.trim() || !contact.trim()) { setError('Renseignez le nom et le contact du client.'); return }
    if (!format) { setError('Créez d’abord un format de mesures.'); return }
    if (selectedFields.length === 0) { setError('Sélectionnez au moins une mesure pour ce ticket.'); return }
    const token = genToken()
    const now = new Date()
    const expires = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000)
    store.update((db) => {
      db.tickets.unshift({
        token, client: client.trim(), contact: contact.trim(), sexe, garment: format.garment,
        formatId: format.id, formatName: format.name, fields: selectedFields,
        status: 'cree', createdAt: now.toISOString(), expiresAt: expires.toISOString(), submittedAt: null, declared: {}, real: {},
      })
    })
    setCreatedLink(`${window.location.origin}/mesure/${token}`)
    setCreatedClient(client.trim())
    setClient(''); setContact(''); setError('')
    refresh()
  }
  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* clipboard indisponible */ }
  }
  const updateReal = (token: string, id: string, value: string) => {
    store.update((db) => { const ticket = db.tickets.find((item) => item.token === token); if (ticket) ticket.real = { ...ticket.real, [id]: value } })
    refresh()
  }
  const setStatus = (token: string, status: Ticket['status']) => {
    store.update((db) => { const ticket = db.tickets.find((item) => item.token === token); if (ticket) ticket.status = status })
    refresh()
  }
  const remove = (token: string) => {
    if (!window.confirm('Supprimer ce ticket et ses mesures ?')) return
    store.update((db) => { db.tickets = db.tickets.filter((item) => item.token !== token) })
    refresh()
  }

  return (
    <div className="space-y-6">
      <section className="card p-5">
        <div className="flex items-start gap-3"><span className="w-11 h-11 rounded-full bg-cream text-terracotta grid place-items-center shrink-0"><UserRound size={21} /></span><div><h2 className="font-display text-3xl font-bold">Créer un ticket client</h2><p className="text-sm text-muted mt-1">Le lien privé expire après 14 jours ou après l’envoi.</p></div></div>
        <form onSubmit={create} className="grid gap-4 mt-5">
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="text-sm font-semibold">Nom du client<input required className="input mt-1" value={client} onChange={(e) => setClient(e.target.value)} placeholder="Nom associé au ticket" /></label>
            <label className="text-sm font-semibold">Contact<input required className="input mt-1" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Téléphone ou email" /></label>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="text-sm font-semibold">Sexe
              <select className="input mt-1" value={sexe} onChange={(e) => setSexe(e.target.value)}><option>Non précisé</option><option>Femme</option><option>Homme</option><option>Autre</option></select>
            </label>
            <label className="text-sm font-semibold">Format de mesures
              <select className="input mt-1" value={format?.id ?? ''} onChange={(e) => chooseFormat(e.target.value)}>{formats.map((item) => <option key={item.id} value={item.id}>{item.name} · {GARMENT_LABELS[item.garment] || item.garment}</option>)}</select>
            </label>
          </div>

          {format ? <section className="bg-cream rounded-2xl p-4">
            <div className="flex items-center justify-between gap-3"><h3 className="font-semibold flex items-center gap-2"><Ruler size={17} className="text-terracotta" />Mesures à demander</h3><span className="text-xs text-muted">{selectedFields.length} champ(s)</span></div>
            <div className="grid sm:grid-cols-2 gap-2 mt-3">
              {format.fields.map((field) => <label key={field.id} className={`flex items-center gap-2 p-2.5 rounded-xl border text-sm cursor-pointer ${selectedIds.includes(field.id) ? 'border-terracotta bg-white' : 'border-transparent bg-white/60'}`}><input type="checkbox" className="w-4 h-4 accent-terracotta" checked={selectedIds.includes(field.id)} onChange={() => toggleField(field.id)} />{field.label}</label>)}
              {extraFields.map((field) => <span key={field.id} className="chip bg-white text-ink border border-terracotta/20">{field.label}<button type="button" aria-label={`Retirer ${field.label}`} className="ml-1" onClick={() => setExtraFields((current) => current.filter((item) => item.id !== field.id))}><X size={13} /></button></span>)}
            </div>
            <div className="flex flex-col sm:flex-row gap-2 mt-3"><input className="input" value={customLabel} onChange={(e) => setCustomLabel(e.target.value)} placeholder="Ajouter une mesure libre, ex. Hanche" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomField() } }} /><select className="input sm:w-32" aria-label="Zone de la mesure libre" value={customZone} onChange={(e) => setCustomZone(e.target.value as 'haut' | 'bas')}><option value="haut">Haut</option><option value="bas">Bas</option></select><button type="button" className="btn btn-outline shrink-0" onClick={addCustomField}><Plus size={16} />Ajouter</button></div>
          </section> : <p className="text-sm text-terracotta bg-cream p-3 rounded-xl">Créez d’abord un format dans l’onglet Formats.</p>}
          {error && <p className="text-sm text-terracotta" role="alert">{error}</p>}
          <button className="btn btn-primary w-full" type="submit"><Link2 size={17} />Créer le lien privé</button>
        </form>
        {createdLink && <div className="mt-4 p-4 bg-cream rounded-2xl"><p className="text-sm font-semibold">Lien créé — envoyez-le au client :</p><p className="text-xs break-all mt-2 text-muted">{createdLink}</p><div className="grid sm:grid-cols-2 gap-2 mt-3"><button className="btn btn-outline !px-2 text-sm" onClick={() => copy(createdLink)}><Copy size={15} />{copied ? 'Copié' : 'Copier'}</button><a className="btn btn-wa !px-2 text-sm" href={waLink(settings.whatsapp, `Bonjour ${createdClient || 'votre client'} ! Voici votre lien privé de mesures FamousOutfits : ${createdLink}\n\nInstagram : ${settings.instagram}\nTikTok : ${settings.tiktok}`)} target="_blank" rel="noreferrer"><MessageCircle size={15} />Envoyer WhatsApp</a></div></div>}
      </section>

      <section>
        <h2 className="font-display text-3xl font-bold mb-3">Tickets ({tickets.length})</h2>
        {tickets.length === 0 ? <div className="card p-6 text-center text-muted">Aucun ticket pour le moment.</div> : <div className="space-y-4">{tickets.map((ticket) => {
          const status = STATUS[ticket.status]
          const StatusIcon = status.icon
          return <article key={ticket.token} className="card p-5">
            <div className="flex items-start justify-between gap-3"><div><h3 className="font-display text-2xl font-bold">{ticket.client}</h3><p className="text-sm text-muted">{ticket.contact} · {ticket.sexe}</p><p className="text-xs text-muted mt-1">{ticket.formatName} · {GARMENT_LABELS[ticket.garment] || ticket.garment}</p></div><span className={`chip ${status.className}`}><StatusIcon size={13} />{status.label}</span></div>
            <p className="text-xs text-muted mt-2">Expire le {new Date(ticket.expiresAt).toLocaleDateString('fr-FR')} · créé le {new Date(ticket.createdAt).toLocaleDateString('fr-FR')}</p>
            <div className="flex flex-wrap gap-2 mt-3"><button className="btn btn-outline !min-h-10 !py-2 text-xs" onClick={() => copy(`${window.location.origin}/mesure/${ticket.token}`)}><Copy size={14} />Copier le lien</button><a className="btn btn-wa !min-h-10 !py-2 text-xs" href={waLink(settings.whatsapp, `Bonjour ${ticket.client} ! Votre lien de mesures : ${window.location.origin}/mesure/${ticket.token}`)} target="_blank" rel="noreferrer"><MessageCircle size={14} />WhatsApp</a>{ticket.status === 'rempli' && <button className="btn btn-primary !min-h-10 !py-2 text-xs" onClick={() => setStatus(ticket.token, 'verifie')}><Check size={14} />Marquer vérifié</button>}<button className="btn btn-outline !min-h-10 !py-2 text-xs text-terracotta" onClick={() => remove(ticket.token)}><Trash2 size={14} />Supprimer</button></div>
            {ticket.status !== 'cree' && <div className="mt-4 border-t border-stone-200 pt-4"><h4 className="font-semibold text-sm">Mesures déclarées et réelles (cm)</h4><div className="grid sm:grid-cols-2 gap-x-5 mt-2">{ticket.fields.map((field) => <div key={field.id} className="py-2 border-b border-stone-100"><div className="flex justify-between text-xs"><span className="text-muted">{field.label}</span><span>Déclaré : <strong>{ticket.declared[field.id] || '—'}</strong></span></div><input aria-label={`Mesure réelle ${field.label}`} type="number" inputMode="decimal" min="0" step="0.1" className="input !min-h-10 !py-1 mt-1 text-sm" placeholder="Réel atelier" value={ticket.real[field.id] ?? ''} onChange={(e) => updateReal(ticket.token, field.id, e.target.value)} /></div>)}</div><button className="btn btn-primary w-full mt-4" onClick={() => downloadTicketPdf(ticket)}><Download size={16} />Télécharger le PDF atelier</button></div>}
          </article>
        })}</div>}
      </section>
    </div>
  )
}
