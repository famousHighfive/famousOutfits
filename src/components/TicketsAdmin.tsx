import { Check, CheckCircle2, Clock3, Copy, Download, Link2, MessageCircle, Plus, Ruler, Save, Trash2, UserRound, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { GARMENT_LABELS, type MeasureDef } from '../config/measures'
import { formatLocalDate } from '../lib/format'
import { downloadTicketPdf } from '../lib/pdf'
import {
  createTicketAdmin,
  deleteTicketAdmin,
  fetchFormatsAdmin,
  fetchTicketsAdmin,
  saveRealMeasurementsAdmin,
  setTicketStatusAdmin,
  type MeasurementFormat,
  type Ticket,
} from '../lib/store'
import { waLink } from '../theme'
import { useSettings } from './SettingsContext'

const STATUS = {
  cree: { label: 'Créé', className: 'bg-amber-100 text-amber-800', icon: Clock3 },
  rempli: { label: 'Rempli', className: 'bg-blue-100 text-blue-800', icon: Ruler },
  verifie: { label: 'Vérifié', className: 'bg-green-100 text-green-800', icon: CheckCircle2 },
} as const

function buildWhatsAppTarget(contact: string, fallbackWorkshop: string): string {
  const digits = contact.replace(/[^0-9]/g, '')
  return digits.length >= 8 ? digits : fallbackWorkshop
}

export default function TicketsAdmin() {
  const { settings } = useSettings()
  const [formats, setFormats] = useState<MeasurementFormat[]>([])
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [client, setClient] = useState('')
  const [contact, setContact] = useState('')
  const [sexe, setSexe] = useState('Non précisé')
  const [formatId, setFormatId] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [extraFields, setExtraFields] = useState<MeasureDef[]>([])
  const [customLabel, setCustomLabel] = useState('')
  const [customZone, setCustomZone] = useState<'haut' | 'bas'>('bas')
  const [created, setCreated] = useState<{ link: string; client: string; contact: string } | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [realDrafts, setRealDrafts] = useState<Record<string, Record<string, string>>>({})
  const [savingRealId, setSavingRealId] = useState<string | null>(null)
  const [savedRealId, setSavedRealId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const reload = async () => {
    setError('')
    try {
      const [f, t] = await Promise.all([fetchFormatsAdmin(), fetchTicketsAdmin()])
      setFormats(f)
      setTickets(t)
      setRealDrafts(Object.fromEntries(t.map((ticket) => [ticket.id, { ...ticket.real }])))
      if (f.length > 0) {
        const exists = f.some((item) => item.id === formatId)
        if (!exists) {
          setFormatId(f[0].id)
          setSelectedIds(f[0].fields.map((field) => field.id))
        }
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chargement impossible.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const format = formats.find((item) => item.id === formatId) ?? formats[0]
  const chooseFormat = (id: string) => {
    const next = formats.find((item) => item.id === id)
    setFormatId(id)
    setSelectedIds(next?.fields.map((field) => field.id) ?? [])
    setExtraFields([])
    setError('')
  }

  const toggleField = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  const addCustomField = () => {
    const label = customLabel.trim()
    if (!label) return
    setExtraFields((current) => [
      ...current,
      { id: `ticket-${crypto.randomUUID()}`, label, hint: 'Mesure en centimètres.', zone: customZone },
    ])
    setCustomLabel('')
  }

  const selectedFields = [
    ...(format?.fields.filter((field) => selectedIds.includes(field.id)) ?? []),
    ...extraFields,
  ]

  const socialFooter = () => {
    const parts: string[] = []
    if (settings.instagram) parts.push(`Instagram : ${settings.instagram}`)
    if (settings.tiktok) parts.push(`TikTok : ${settings.tiktok}`)
    if (settings.youtube) parts.push(`YouTube : ${settings.youtube}`)
    return parts.length > 0 ? `\n\nNos réseaux :\n${parts.join('\n')}` : ''
  }

  const buildMessage = (name: string, link: string) =>
    `Bonjour ${name} ! Voici votre lien privé de prise de mesures FamousOutfits : ${link}${socialFooter()}`

  const create = async (event: FormEvent) => {
    event.preventDefault()
    if (!client.trim() || !contact.trim()) {
      setError('Renseignez le nom et le contact du client.')
      return
    }
    if (!format) {
      setError('Créez d’abord un format dans l’onglet Formats.')
      return
    }
    if (selectedFields.length === 0) {
      setError('Sélectionnez au moins une mesure.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const res = await createTicketAdmin({
        client: client.trim(),
        contact: contact.trim(),
        sexe,
        garment: format.garment,
        formatId: format.id,
        formatName: format.name,
        fields: selectedFields,
      })
      setCreated({
        link: `${window.location.origin}/mesure/${res.token}`,
        client: res.client,
        contact: res.contact,
      })
      setClient('')
      setContact('')
      setExtraFields([])
      await reload()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Création impossible.')
    } finally {
      setBusy(false)
    }
  }

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1800)
    } catch { /* clipboard indisponible */ }
  }

  const updateRealLocal = (ticketId: string, fieldId: string, value: string) => {
    setRealDrafts((current) => ({
      ...current,
      [ticketId]: { ...(current[ticketId] ?? {}), [fieldId]: value },
    }))
  }

  const saveReal = async (ticketId: string) => {
    setSavingRealId(ticketId)
    setError('')
    try {
      await saveRealMeasurementsAdmin(ticketId, realDrafts[ticketId] ?? {})
      setSavedRealId(ticketId)
      setTimeout(() => setSavedRealId((curr) => (curr === ticketId ? null : curr)), 1800)
      await reload()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sauvegarde impossible.')
    } finally {
      setSavingRealId(null)
    }
  }

  const markStatus = async (ticketId: string, status: Ticket['status']) => {
    try {
      await setTicketStatusAdmin(ticketId, status)
      await reload()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Mise à jour impossible.')
    }
  }

  const remove = async (ticket: Ticket) => {
    if (!window.confirm(`Supprimer le ticket de « ${ticket.client} » et ses mesures ?`)) return
    try {
      await deleteTicketAdmin(ticket.id)
      await reload()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Suppression impossible.')
    }
  }

  if (loading) return <div className="card p-6 text-sm text-muted">Chargement des tickets…</div>

  return (
    <div className="space-y-6">
      <section className="card p-5">
        <div className="flex items-start gap-3">
          <span className="w-11 h-11 rounded-full bg-cream text-terracotta grid place-items-center shrink-0">
            <UserRound size={21} />
          </span>
          <div>
            <h2 className="font-display text-3xl font-bold">Créer un ticket client</h2>
            <p className="text-sm text-muted mt-1">Le lien privé (128 bits) expire après 14 jours ou dès l’envoi.</p>
          </div>
        </div>

        <form onSubmit={(e) => void create(e)} className="grid gap-4 mt-5">
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="text-sm font-semibold">
              Nom du client
              <input required className="input mt-1" value={client} onChange={(e) => setClient(e.target.value)} placeholder="Nom complet ou prénom" />
            </label>
            <label className="text-sm font-semibold">
              Contact (WhatsApp ou email)
              <input required className="input mt-1" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Ex. 229XXXXXXXX" />
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="text-sm font-semibold">
              Sexe
              <select className="input mt-1" value={sexe} onChange={(e) => setSexe(e.target.value)}>
                <option>Non précisé</option>
                <option>Femme</option>
                <option>Homme</option>
                <option>Autre</option>
              </select>
            </label>
            <label className="text-sm font-semibold">
              Format de mesures
              <select className="input mt-1" value={format?.id ?? ''} onChange={(e) => chooseFormat(e.target.value)}>
                {formats.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} · {GARMENT_LABELS[item.garment] || item.garment}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {format ? (
            <section className="bg-cream rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold flex items-center gap-2">
                  <Ruler size={17} className="text-terracotta" />
                  Mesures à demander
                </h3>
                <span className="text-xs text-muted">{selectedFields.length} champ(s)</span>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {format.fields.map((field) => (
                  <label
                    key={field.id}
                    className={`flex items-center gap-2 min-h-11 p-2.5 rounded-xl border text-sm cursor-pointer ${
                      selectedIds.includes(field.id) ? 'border-terracotta bg-surface' : 'border-transparent bg-surface/60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="w-4 h-4 accent-terracotta"
                      checked={selectedIds.includes(field.id)}
                      onChange={() => toggleField(field.id)}
                    />
                    {field.label}
                  </label>
                ))}
                {extraFields.map((field) => (
                  <span key={field.id} className="chip bg-surface text-ink border border-terracotta/30 min-h-11 justify-between">
                    {field.label}
                    <button
                      type="button"
                      aria-label={`Retirer ${field.label}`}
                      className="w-7 h-7 grid place-items-center cursor-pointer"
                      onClick={() => setExtraFields((curr) => curr.filter((item) => item.id !== field.id))}
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  className="input"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  placeholder="Mesure libre, ex. Longueur manche"
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomField() } }}
                />
                <select className="input sm:w-32" aria-label="Zone" value={customZone} onChange={(e) => setCustomZone(e.target.value as 'haut' | 'bas')}>
                  <option value="haut">Haut</option>
                  <option value="bas">Bas</option>
                </select>
                <button type="button" className="btn btn-outline shrink-0" onClick={addCustomField}>
                  <Plus size={16} />Ajouter
                </button>
              </div>
            </section>
          ) : (
            <p className="text-sm text-terracotta bg-cream p-3 rounded-xl">Créez d’abord un format dans l’onglet Formats.</p>
          )}

          {error && <p className="text-sm text-terracotta" role="alert">{error}</p>}
          <button className="btn btn-primary w-full" type="submit" disabled={busy}>
            <Link2 size={17} />
            {busy ? 'Création…' : 'Créer le lien privé'}
          </button>
        </form>

        {created && (
          <div className="mt-4 p-4 bg-cream rounded-2xl space-y-3">
            <p className="text-sm font-semibold">Lien créé pour {created.client} :</p>
            <p className="text-xs break-all text-muted">{created.link}</p>
            <div className="grid sm:grid-cols-2 gap-2">
              <button type="button" className="btn btn-outline text-sm" onClick={() => void copy(created.link, 'created')}>
                {copiedKey === 'created' ? <><Check size={15} />Copié</> : <><Copy size={15} />Copier le lien</>}
              </button>
              <a
                className="btn btn-wa text-sm"
                href={waLink(buildWhatsAppTarget(created.contact, settings.whatsapp), buildMessage(created.client, created.link))}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={15} />
                Envoyer sur WhatsApp
              </a>
            </div>
          </div>
        )}
      </section>

      <section>
        <h2 className="font-display text-3xl font-bold mb-3">Tickets ({tickets.length})</h2>
        {tickets.length === 0 ? (
          <div className="card p-6 text-center text-muted">Aucun ticket pour le moment.</div>
        ) : (
          <div className="space-y-4">
            {tickets.map((ticket) => {
              const status = STATUS[ticket.status]
              const StatusIcon = status.icon
              const link = `${window.location.origin}/mesure/${ticket.token}`
              const realMap = realDrafts[ticket.id] ?? {}
              return (
                <article key={ticket.id} className="card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-2xl font-bold">{ticket.client}</h3>
                      <p className="text-sm text-muted">{ticket.contact} · {ticket.sexe}</p>
                      <p className="text-xs text-muted mt-1">{ticket.formatName} · {GARMENT_LABELS[ticket.garment] || ticket.garment}</p>
                    </div>
                    <span className={`chip shrink-0 ${status.className}`}>
                      <StatusIcon size={13} />{status.label}
                    </span>
                  </div>

                  <p className="text-xs text-muted">
                    Créé le {formatLocalDate(ticket.createdAt)} · expire le {formatLocalDate(ticket.expiresAt)}
                  </p>

                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn btn-outline !px-3 text-xs" onClick={() => void copy(link, ticket.id)}>
                      {copiedKey === ticket.id ? <><Check size={14} />Copié</> : <><Copy size={14} />Copier le lien</>}
                    </button>
                    <a
                      className="btn btn-wa !px-3 text-xs"
                      href={waLink(buildWhatsAppTarget(ticket.contact, settings.whatsapp), buildMessage(ticket.client, link))}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle size={14} />WhatsApp
                    </a>
                    {ticket.status === 'rempli' && (
                      <button type="button" className="btn btn-primary !px-3 text-xs" onClick={() => void markStatus(ticket.id, 'verifie')}>
                        <Check size={14} />Marquer vérifié
                      </button>
                    )}
                    <button type="button" className="btn btn-outline !px-3 text-xs text-terracotta" onClick={() => void remove(ticket)}>
                      <Trash2 size={14} />Supprimer
                    </button>
                  </div>

                  {ticket.status !== 'cree' && (
                    <div className="border-t border-line pt-4 space-y-3">
                      <h4 className="font-semibold text-sm">Mesures déclarées et réelles (cm)</h4>
                      <div className="grid sm:grid-cols-2 gap-x-5">
                        {ticket.fields.map((field) => (
                          <div key={field.id} className="py-2 border-b border-line/60">
                            <div className="flex justify-between text-xs gap-2">
                              <span className="text-muted">{field.label}</span>
                              <span>Déclaré : <strong>{ticket.declared[field.id] || '—'}</strong></span>
                            </div>
                            <input
                              aria-label={`Mesure réelle ${field.label}`}
                              type="text"
                              inputMode="decimal"
                              className="input !min-h-11 !py-1.5 mt-1 text-sm"
                              placeholder="Réel atelier"
                              value={realMap[field.id] ?? ''}
                              onChange={(e) => updateRealLocal(ticket.id, field.id, e.target.value)}
                            />
                          </div>
                        ))}
                      </div>
                      <div className="grid sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          className="btn btn-outline w-full"
                          disabled={savingRealId === ticket.id}
                          onClick={() => void saveReal(ticket.id)}
                        >
                          {savedRealId === ticket.id ? <><Check size={16} />Réel enregistré</> : <><Save size={16} />{savingRealId === ticket.id ? 'Enregistrement…' : 'Enregistrer le réel'}</>}
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary w-full"
                          onClick={() => downloadTicketPdf({ ...ticket, real: realMap })}
                        >
                          <Download size={16} />Télécharger le PDF atelier
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
