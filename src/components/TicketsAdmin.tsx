import { Check, CheckCircle2, Clock3, Copy, Download, FileImage, Link2, MessageCircle, Pencil, Plus, Ruler, Save, Share2, Trash2, UserRound, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { GARMENT_LABELS, type MeasureDef } from '../config/measures'
import { formatLocalDate } from '../lib/format'
import { downloadFormatImage, downloadTicketPdf } from '../lib/pdf'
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
import ConfirmModal from './ConfirmModal'
import { useSettings } from './SettingsContext'

const STATUS = {
  cree: { label: 'En attente', className: 'bg-amber-100 text-amber-800', icon: Clock3 },
  rempli: { label: 'Reçu', className: 'bg-blue-100 text-blue-800', icon: Ruler },
  verifie: { label: 'Vérifié', className: 'bg-green-100 text-green-800', icon: CheckCircle2 },
} as const

function buildWhatsAppTarget(contact: string, fallbackWorkshop: string): string {
  const digits = contact.replace(/[^0-9]/g, '')
  return digits.length >= 8 ? digits : fallbackWorkshop
}

export default function TicketsAdmin({ preselectedFormatId }: { preselectedFormatId?: string | null }) {
  const { settings } = useSettings()
  const [formats, setFormats] = useState<MeasurementFormat[]>([])
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [client, setClient] = useState('')
  const [contact, setContact] = useState('')
  const [sexe, setSexe] = useState('Femme')
  const [formatId, setFormatId] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [extraFields, setExtraFields] = useState<MeasureDef[]>([])
  const [editedLabels, setEditedLabels] = useState<Record<string, string>>({})
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null)
  const [editingLabelValue, setEditingLabelValue] = useState('')
  const [customLabel, setCustomLabel] = useState('')
  const [customZone, setCustomZone] = useState<'haut' | 'bas'>('bas')
  const [created, setCreated] = useState<{
    link: string; client: string; contact: string; formatName: string; fields: MeasureDef[]; garment: Ticket['garment']; sexe: string
  } | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [realDrafts, setRealDrafts] = useState<Record<string, Record<string, string>>>({})
  const [savingRealId, setSavingRealId] = useState<string | null>(null)
  const [savedRealId, setSavedRealId] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Ticket | null>(null)
  const [deleting, setDeleting] = useState(false)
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
        const target =
          (preselectedFormatId && f.find((item) => item.id === preselectedFormatId)) ||
          f.find((item) => item.id === formatId) ||
          f[0]
        setFormatId(target.id)
        setSelectedIds(target.fields.map((field) => field.id))
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chargement impossible.')
    } finally { setLoading(false) }
  }

  useEffect(() => {
    void reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectedFormatId])

  const format = formats.find((item) => item.id === formatId) ?? formats[0]

  const chooseFormat = (id: string) => {
    const next = formats.find((item) => item.id === id)
    setFormatId(id)
    setSelectedIds(next?.fields.map((field) => field.id) ?? [])
    setExtraFields([])
    setEditedLabels({})
    setEditingFieldId(null)
    setError('')
  }

  const startEditField = (field: MeasureDef) => {
    setEditingFieldId(field.id)
    setEditingLabelValue(editedLabels[field.id] ?? field.label)
  }

  const saveEditField = (id: string, isExtra: boolean) => {
    const clean = editingLabelValue.trim()
    if (!clean) return
    if (isExtra) {
      setExtraFields((curr) => curr.map((item) => (item.id === id ? { ...item, label: clean } : item)))
    } else {
      setEditedLabels((curr) => ({ ...curr, [id]: clean }))
    }
    setEditingFieldId(null)
    setEditingLabelValue('')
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
    ...(format?.fields
      .filter((field) => selectedIds.includes(field.id))
      .map((field) => ({ ...field, label: editedLabels[field.id] ?? field.label })) ?? []),
    ...extraFields,
  ]

  const buildMessage = (name: string, link: string, fields: MeasureDef[]) => {
    const socials = [
      settings.instagram && `Instagram : ${settings.instagram}`,
      settings.tiktok && `TikTok : ${settings.tiktok}`,
      settings.facebook && `Facebook : ${settings.facebook}`,
    ].filter(Boolean).join('\n')
    return (
      `Bonjour ${name} ! Voici votre fiche de mesures FamousOutfits (${fields.length} mesures).\n` +
      `Lien direct : ${link}\n\n` +
      `Vous pouvez aussi passer chez un tailleur près de chez vous pour noter ces mesures sur papier et me les renvoyer ici.` +
      (socials ? `\n\nNos réseaux :\n${socials}` : '')
    )
  }

  const create = async (event: FormEvent) => {
    event.preventDefault()
    if (!client.trim() || !contact.trim()) {
      setError('Renseignez le nom et le contact du client.')
      return
    }
    if (!format || selectedFields.length === 0) {
      setError('Choisissez un format et au moins une mesure.')
      return
    }
    setBusy(true); setError('')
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
        formatName: format.name,
        fields: selectedFields,
        garment: format.garment,
        sexe,
      })
      setClient('')
      setContact('')
      setExtraFields([])
      await reload()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Création impossible.')
    } finally { setBusy(false) }
  }

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1800)
    } catch { /* ignore */ }
  }

  const shareText = async (title: string, text: string, url: string) => {
    if (navigator.share) {
      try { await navigator.share({ title, text, url }); return } catch { /* ignore */ }
    }
    await copy(text, url)
  }

  const saveReal = async (ticketId: string) => {
    setSavingRealId(ticketId); setError('')
    try {
      await saveRealMeasurementsAdmin(ticketId, realDrafts[ticketId] ?? {})
      setSavedRealId(ticketId)
      setTimeout(() => setSavedRealId((curr) => (curr === ticketId ? null : curr)), 1800)
      await reload()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sauvegarde impossible.')
    } finally { setSavingRealId(null) }
  }

  if (loading) return <div className="card p-6 text-sm text-muted">Chargement des tickets…</div>

  return (
    <div className="space-y-6">
      {/* Explication chaleureuse en haut */}
      <div className="card p-5 bg-cream border-0 flex gap-3.5 items-start">
        <span className="w-11 h-11 rounded-2xl bg-surface text-terracotta grid place-items-center shrink-0">
          <Ruler size={21} />
        </span>
        <div className="space-y-1">
          <h2 className="font-display text-3xl font-bold leading-none">Fiches de mesures clients</h2>
          <p className="text-sm text-muted leading-relaxed">
            Créez un ticket pour un client qui est loin de vous : envoyez-lui le <strong>lien</strong>, le <strong>PDF</strong> ou l’<strong>image</strong>. Il passe chez un tailleur près de chez lui, note les mesures demandées sur papier et vous renvoie les retours.
          </p>
        </div>
      </div>

      {/* Formulaire soft de création */}
      <section className="card p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-full bg-cream text-terracotta grid place-items-center shrink-0">
            <UserRound size={19} />
          </span>
          <div>
            <h3 className="font-display text-2xl font-bold">Nouveau ticket client</h3>
            <p className="text-xs text-muted">Ajustez les mesures si besoin avant de générer la fiche.</p>
          </div>
        </div>

        <form onSubmit={(e) => void create(e)} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3">
            <label className="text-sm font-semibold">
              Nom du client
              <input required className="input mt-1" value={client} onChange={(e) => setClient(e.target.value)} placeholder="Ex. Nadia Kossou" />
            </label>
            <label className="text-sm font-semibold">
              WhatsApp ou contact
              <input required className="input mt-1" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Ex. 22901XXXXXXXX" />
            </label>
            <label className="text-sm font-semibold">
              Sexe
              <select className="input mt-1" value={sexe} onChange={(e) => setSexe(e.target.value)}>
                <option>Femme</option>
                <option>Homme</option>
                <option>Non précisé</option>
              </select>
            </label>
          </div>

          <label className="block text-sm font-semibold">
            Format de mesures
            <select className="input mt-1" value={format?.id ?? ''} onChange={(e) => chooseFormat(e.target.value)}>
              {formats.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} — {item.fields.length} mesures
                </option>
              ))}
            </select>
          </label>

          {format && (
            <div className="bg-cream rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Mesures incluses</span>
                <span className="chip bg-surface text-terracotta">{selectedFields.length} mesure(s)</span>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {format.fields.map((field) => {
                  const checked = selectedIds.includes(field.id)
                  const displayLabel = editedLabels[field.id] ?? field.label
                  const isEditing = editingFieldId === field.id
                  return (
                    <div
                      key={field.id}
                      className={`flex items-center gap-2 min-h-11 px-3 py-1.5 rounded-xl border text-sm transition ${
                        checked ? 'border-terracotta bg-surface font-medium' : 'border-transparent bg-surface/55 text-muted'
                      }`}
                    >
                      <input type="checkbox" className="w-4 h-4 accent-terracotta shrink-0" checked={checked} onChange={() => toggleField(field.id)} />
                      {isEditing ? (
                        <div className="flex items-center gap-1 flex-1 min-w-0">
                          <input
                            className="input !min-h-8 !py-1 !px-2 text-xs flex-1 min-w-0"
                            value={editingLabelValue}
                            onChange={(e) => setEditingLabelValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') { e.preventDefault(); saveEditField(field.id, false) }
                              if (e.key === 'Escape') setEditingFieldId(null)
                            }}
                          />
                          <button type="button" aria-label="Valider" onClick={() => saveEditField(field.id, false)} className="w-8 h-8 rounded-lg grid place-items-center text-green-700 hover:bg-cream cursor-pointer shrink-0">
                            <Check size={14} />
                          </button>
                          <button type="button" aria-label="Annuler" onClick={() => setEditingFieldId(null)} className="w-8 h-8 rounded-lg grid place-items-center text-muted hover:bg-cream cursor-pointer shrink-0">
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="truncate flex-1">{displayLabel}</span>
                          <button type="button" aria-label={`Modifier ${displayLabel}`} onClick={() => startEditField(field)} className="w-8 h-8 rounded-lg grid place-items-center text-muted hover:text-terracotta hover:bg-cream cursor-pointer shrink-0">
                            <Pencil size={13} />
                          </button>
                          {checked && (
                            <button type="button" aria-label={`Retirer ${displayLabel}`} onClick={() => toggleField(field.id)} className="w-8 h-8 rounded-lg grid place-items-center text-muted hover:text-red-600 hover:bg-cream cursor-pointer shrink-0">
                              <Trash2 size={13} />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )
                })}
                {extraFields.map((field) => {
                  const isEditing = editingFieldId === field.id
                  return (
                    <div key={field.id} className="flex items-center gap-2 min-h-11 px-3 py-1.5 rounded-xl border border-terracotta/40 bg-surface text-sm font-medium">
                      {isEditing ? (
                        <div className="flex items-center gap-1 flex-1 min-w-0">
                          <input
                            className="input !min-h-8 !py-1 !px-2 text-xs flex-1 min-w-0"
                            value={editingLabelValue}
                            onChange={(e) => setEditingLabelValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') { e.preventDefault(); saveEditField(field.id, true) }
                              if (e.key === 'Escape') setEditingFieldId(null)
                            }}
                          />
                          <button type="button" aria-label="Valider" onClick={() => saveEditField(field.id, true)} className="w-8 h-8 rounded-lg grid place-items-center text-green-700 hover:bg-cream cursor-pointer shrink-0">
                            <Check size={14} />
                          </button>
                          <button type="button" aria-label="Annuler" onClick={() => setEditingFieldId(null)} className="w-8 h-8 rounded-lg grid place-items-center text-muted hover:bg-cream cursor-pointer shrink-0">
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="truncate flex-1">{field.label}</span>
                          <button type="button" aria-label={`Modifier ${field.label}`} onClick={() => startEditField(field)} className="w-8 h-8 rounded-lg grid place-items-center text-muted hover:text-terracotta hover:bg-cream cursor-pointer shrink-0">
                            <Pencil size={13} />
                          </button>
                          <button type="button" aria-label={`Supprimer ${field.label}`} onClick={() => setExtraFields((curr) => curr.filter((i) => i.id !== field.id))} className="w-8 h-8 rounded-lg grid place-items-center text-muted hover:text-red-600 hover:bg-cream cursor-pointer shrink-0">
                            <Trash2 size={13} />
                          </button>
                        </>
                      )}
                    </div>
                  )
                })}
              </div>
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <input
                  className="input"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  placeholder="Ajouter une mesure libre (ex. Largeur manche)"
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomField() } }}
                />
                <select className="input sm:w-32" aria-label="Zone" value={customZone} onChange={(e) => setCustomZone(e.target.value as 'haut' | 'bas')}>
                  <option value="haut">Haut</option>
                  <option value="bas">Bas</option>
                </select>
                <button type="button" className="btn btn-outline shrink-0" onClick={addCustomField}><Plus size={16} />Ajouter</button>
              </div>
            </div>
          )}

          {error && <p className="text-sm text-terracotta" role="alert">{error}</p>}
          <button className="btn btn-primary w-full" type="submit" disabled={busy}>
            <Link2 size={17} />
            {busy ? 'Création…' : 'Générer la fiche (Lien + PDF + Image)'}
          </button>
        </form>

        {created && (
          <div className="p-4 bg-cream rounded-2xl border border-terracotta/25 space-y-3 animate-fade-up">
            <p className="text-sm font-bold text-ink">Fiche prête pour {created.client} !</p>
            <p className="text-xs break-all text-muted">{created.link}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button type="button" className="btn btn-outline !px-2 text-xs" onClick={() => void copy(created.link, 'created')}>
                {copiedKey === 'created' ? <><Check size={14} />Copié</> : <><Copy size={14} />Lien</>}
              </button>
              <button
                type="button"
                className="btn btn-outline !px-2 text-xs"
                onClick={() => downloadTicketPdf({ client: created.client, sexe: created.sexe, contact: created.contact, garment: created.garment, formatName: created.formatName, fields: created.fields, submittedAt: null, declared: {} })}
              >
                <Download size={14} />PDF
              </button>
              <button
                type="button"
                className="btn btn-outline !px-2 text-xs"
                onClick={() => downloadFormatImage(`${created.client} — ${created.formatName}`, `${created.fields.length} mesures requises`, created.fields)}
              >
                <FileImage size={14} />Image
              </button>
              <a
                className="btn btn-wa !px-2 text-xs"
                href={waLink(buildWhatsAppTarget(created.contact, settings.whatsapp), buildMessage(created.client, created.link, created.fields))}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={14} />WhatsApp
              </a>
            </div>
          </div>
        )}
      </section>

      {/* Liste des tickets existants */}
      <section className="space-y-3">
        <h3 className="font-display text-3xl font-bold">Mes tickets ({tickets.length})</h3>
        {tickets.length === 0 ? (
          <div className="card p-6 text-center text-muted text-sm">Aucun ticket créé pour le moment.</div>
        ) : (
          <div className="space-y-4">
            {tickets.map((ticket) => {
              const status = STATUS[ticket.status]
              const StatusIcon = status.icon
              const link = `${window.location.origin}/mesure/${ticket.token}`
              const realMap = realDrafts[ticket.id] ?? {}
              const msg = buildMessage(ticket.client, link, ticket.fields)
              return (
                <article key={ticket.id} className="card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="font-display text-2xl font-bold">{ticket.client}</h4>
                      <p className="text-xs text-muted">{ticket.contact} · {ticket.sexe} · {ticket.formatName}</p>
                      <p className="text-[11px] text-muted mt-0.5">
                        Créé le {formatLocalDate(ticket.createdAt)} · expire le {formatLocalDate(ticket.expiresAt)} · {GARMENT_LABELS[ticket.garment]}
                      </p>
                    </div>
                    <span className={`chip shrink-0 ${status.className}`}><StatusIcon size={13} />{status.label}</span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn btn-outline !px-3 text-xs" onClick={() => void copy(link, ticket.id)}>
                      {copiedKey === ticket.id ? <><Check size={14} />Copié</> : <><Copy size={14} />Lien</>}
                    </button>
                    <button type="button" className="btn btn-outline !px-3 text-xs" onClick={() => downloadTicketPdf({ ...ticket, real: realMap })}>
                      <Download size={14} />PDF
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline !px-3 text-xs"
                      onClick={() => downloadFormatImage(`${ticket.client} — ${ticket.formatName}`, `${ticket.fields.length} mesures`, ticket.fields, ticket.declared)}
                    >
                      <FileImage size={14} />Image
                    </button>
                    <button type="button" className="btn btn-outline !px-3 text-xs" onClick={() => void shareText(`Fiche ${ticket.client}`, msg, link)}>
                      <Share2 size={14} />Partager
                    </button>
                    <a
                      className="btn btn-wa !px-3 text-xs"
                      href={waLink(buildWhatsAppTarget(ticket.contact, settings.whatsapp), msg)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle size={14} />WhatsApp
                    </a>
                    {ticket.status === 'rempli' && (
                      <button type="button" className="btn btn-primary !px-3 text-xs" onClick={() => void setTicketStatusAdmin(ticket.id, 'verifie').then(reload)}>
                        <Check size={14} />Vérifié
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-outline !px-3 text-xs text-terracotta"
                      onClick={() => setPendingDelete(ticket)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  {ticket.status !== 'cree' && (
                    <div className="border-t border-line pt-4 space-y-3">
                      <h5 className="font-semibold text-sm">Mesures déclarées et réelles (cm)</h5>
                      <div className="grid sm:grid-cols-2 gap-x-5">
                        {ticket.fields.map((field) => (
                          <div key={field.id} className="py-2 border-b border-line/60">
                            <div className="flex justify-between text-xs gap-2">
                              <span className="text-muted">{field.label}</span>
                              <span>Déclaré : <strong>{ticket.declared[field.id] || '—'}</strong></span>
                            </div>
                            <input
                              aria-label={`Réel ${field.label}`}
                              type="text"
                              inputMode="decimal"
                              className="input !min-h-10 !py-1 mt-1 text-sm"
                              placeholder="Mesure réelle atelier (cm)"
                              value={realMap[field.id] ?? ''}
                              onChange={(e) => setRealDrafts((curr) => ({ ...curr, [ticket.id]: { ...(curr[ticket.id] ?? {}), [field.id]: e.target.value } }))}
                            />
                          </div>
                        ))}
                      </div>
                      <button type="button" className="btn btn-outline w-full text-sm" disabled={savingRealId === ticket.id} onClick={() => void saveReal(ticket.id)}>
                        {savedRealId === ticket.id ? <><Check size={16} />Réel enregistré</> : <><Save size={16} />{savingRealId === ticket.id ? 'Enregistrement…' : 'Enregistrer les mesures réelles'}</>}
                      </button>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>

      {pendingDelete && (
        <ConfirmModal
          title="Supprimer ce ticket ?"
          message={`La fiche de mesures de « ${pendingDelete.client} » et ses valeurs associées seront supprimées.`}
          confirmLabel="Supprimer"
          busy={deleting}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            setDeleting(true)
            void deleteTicketAdmin(pendingDelete.id)
              .then(() => { setPendingDelete(null); return reload() })
              .catch((c) => setError(c instanceof Error ? c.message : 'Suppression impossible.'))
              .finally(() => setDeleting(false))
          }}
        />
      )}
    </div>
  )
}
