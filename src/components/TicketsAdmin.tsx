import { Bell, BookmarkPlus, Check, CheckCircle2, Clock3, Copy, Download, FileImage, Link2, MessageCircle, Pencil, Plus, Ruler, Save, Share2, Trash2, UserPlus, UserRound, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { MEASURE_GROUPS, MEASURE_NOTE, type MeasureDef } from '../config/measures'
import { formatLocalDate } from '../lib/format'
import { downloadFormatImage, downloadTicketPdf } from '../lib/pdf'
import {
  createTicketAdmin,
  deleteTicketAdmin,
  fetchFormatsAdmin,
  fetchTicketsAdmin,
  recordAudit,
  saveClientAdmin,
  saveFormatAdmin,
  saveRealMeasurementsAdmin,
  setTicketStatusAdmin,
  type MeasurementFormat,
  type Ticket,
} from '../lib/store'
import { waLink } from '../theme'
import AdminHelpGuide from './AdminHelpGuide'
import BulkActionBar from './BulkActionBar'
import ConfirmModal from './ConfirmModal'
import ModalPortal from './ModalPortal'
import { useSettings } from './SettingsContext'
import { useToast } from './ToastProvider'

const STATUS = {
  cree: { label: 'En attente', className: 'bg-amber-100 text-amber-800', icon: Clock3 },
  rempli: { label: 'Reçu', className: 'bg-blue-100 text-blue-800', icon: Ruler },
  verifie: { label: 'Vérifié', className: 'bg-green-100 text-green-800', icon: CheckCircle2 },
} as const

const HELP_STEPS = [
  { title: 'Remplir le client', text: 'Indiquez le nom et le numéro WhatsApp de votre client éloigné.', target: '[data-tour="ticket-client"]' },
  { title: 'Choisir les mesures', text: 'Cochez les mesures de votre cahier (Femme ou Homme), chargez un modèle réutilisable ou modifiez les libellés.', target: '[data-tour="ticket-measures"]' },
  { title: 'Générer la fiche', text: 'Envoyez le lien/PDF/image au client et enregistrez la sélection comme format si besoin.', target: '[data-tour="ticket-submit"]' },
]

function buildWhatsAppTarget(contact: string, fallbackWorkshop: string): string {
  const digits = contact.replace(/[^0-9]/g, '')
  return digits.length >= 8 ? digits : fallbackWorkshop
}

export default function TicketsAdmin({
  preselectedFormatId,
  onPendingReturnsChange,
}: {
  preselectedFormatId?: string | null
  onPendingReturnsChange?: (count: number) => void
}) {
  const { settings } = useSettings()
  const toast = useToast()
  const [formats, setFormats] = useState<MeasurementFormat[]>([])
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [client, setClient] = useState('')
  const [contact, setContact] = useState('')
  const [sexe, setSexe] = useState('Femme')
  const [formatId, setFormatId] = useState('')
  const [selectedFields, setSelectedFields] = useState<MeasureDef[]>([])
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null)
  const [editingLabelValue, setEditingLabelValue] = useState('')
  const [customLabel, setCustomLabel] = useState('')
  const [customZone, setCustomZone] = useState<'haut' | 'bas'>('haut')
  const [saveFormatOpen, setSaveFormatOpen] = useState(false)
  const [newFormatName, setNewFormatName] = useState('')
  const [savingFormat, setSavingFormat] = useState(false)
  const [created, setCreated] = useState<{
    link: string; client: string; contact: string; formatName: string; fields: MeasureDef[]; garment: Ticket['garment']; sexe: string
  } | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [realDrafts, setRealDrafts] = useState<Record<string, Record<string, string>>>({})
  const [savingRealId, setSavingRealId] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Ticket | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [convertTicket, setConvertTicket] = useState<Ticket | null>(null)
  const [convertStep, setConvertStep] = useState<1 | 2>(1)
  const [converting, setConverting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [statusFilter, setStatusFilter] = useState<'all' | 'rempli' | 'cree' | 'verifie'>('all')
  const [showAllTickets, setShowAllTickets] = useState(false)
  const [selectedTicketIds, setSelectedTicketIds] = useState<Set<string>>(new Set())
  const [bulkBusy, setBulkBusy] = useState(false)
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false)

  const reload = async () => {
    try {
      const [f, t] = await Promise.all([fetchFormatsAdmin(), fetchTicketsAdmin()])
      setFormats(f)
      setTickets(t)
      onPendingReturnsChange?.(t.filter((item) => item.status === 'rempli').length)
      setRealDrafts(Object.fromEntries(t.map((ticket) => [ticket.id, { ...ticket.real }])))
      if (preselectedFormatId) {
        const target = f.find((item) => item.id === preselectedFormatId)
        if (target) {
          setFormatId(target.id)
          setSelectedFields(target.fields.map((field) => ({ ...field })))
        }
      }
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Chargement impossible.')
    } finally { setLoading(false) }
  }

  useEffect(() => {
    void reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectedFormatId])

  const selectedIds = new Set(selectedFields.map((f) => f.id))
  const visibleGroups =
    sexe === 'Homme'
      ? MEASURE_GROUPS.filter((g) => g.id.startsWith('homme-'))
      : sexe === 'Femme'
        ? MEASURE_GROUPS.filter((g) => g.id.startsWith('femme-'))
        : MEASURE_GROUPS
  const pendingReturnsCount = tickets.filter((t) => t.status === 'rempli').length
  const filteredTickets =
    statusFilter === 'all' ? tickets : tickets.filter((t) => t.status === statusFilter)
  const visibleTickets = showAllTickets ? filteredTickets : filteredTickets.slice(0, 5)

  const toggleSelectTicket = (id: string) => {
    setSelectedTicketIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAllVisibleTickets = () => {
    const visibleIds = visibleTickets.map((t) => t.id)
    const allIn = visibleIds.length > 0 && visibleIds.every((id) => selectedTicketIds.has(id))
    setSelectedTicketIds(allIn ? new Set() : new Set(visibleIds))
  }

  const runBulkVerifyTickets = async () => {
    const targets = tickets.filter((t) => selectedTicketIds.has(t.id) && t.status === 'rempli')
    if (targets.length === 0) {
      toast.info('Aucun ticket « Reçu » dans la sélection.')
      return
    }
    setBulkBusy(true)
    try {
      await Promise.all(targets.map((t) => setTicketStatusAdmin(t.id, 'verifie')))
      recordAudit('ticket_verified', 'ticket', `${targets.length} tickets vérifiés`)
      toast.success(`${targets.length} ticket(s) marqué(s) vérifié(s).`)
      setSelectedTicketIds(new Set())
      await reload()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Action impossible.')
    } finally { setBulkBusy(false) }
  }

  const runBulkDeleteTickets = async () => {
    const targets = tickets.filter((t) => selectedTicketIds.has(t.id))
    setBulkBusy(true)
    try {
      await Promise.all(targets.map((t) => deleteTicketAdmin(t.id)))
      recordAudit('ticket_deleted', 'ticket', `${targets.length} tickets supprimés`)
      toast.success(`${targets.length} ticket(s) supprimé(s).`)
      setSelectedTicketIds(new Set())
      setConfirmBulkDelete(false)
      await reload()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Suppression impossible.')
    } finally { setBulkBusy(false) }
  }

  const applyFormat = (id: string) => {
    setFormatId(id)
    setEditingFieldId(null)
    if (!id) {
      setSelectedFields([])
      return
    }
    const next = formats.find((item) => item.id === id)
    if (next) {
      setSelectedFields(next.fields.map((field) => ({ ...field })))
      toast.info(`Modèle « ${next.name} » chargé.`)
    }
  }

  const toggleCatalogMeasure = (measure: MeasureDef) => {
    setSelectedFields((curr) =>
      curr.some((m) => m.id === measure.id)
        ? curr.filter((m) => m.id !== measure.id)
        : [...curr, { ...measure }],
    )
  }

  const startEditField = (field: MeasureDef) => {
    setEditingFieldId(field.id)
    setEditingLabelValue(field.label)
  }

  const saveEditField = (id: string) => {
    const clean = editingLabelValue.trim()
    if (!clean) return
    setSelectedFields((curr) => curr.map((item) => (item.id === id ? { ...item, label: clean } : item)))
    setEditingFieldId(null)
    setEditingLabelValue('')
  }

  const addCustomField = () => {
    const label = customLabel.trim()
    if (!label) return
    setSelectedFields((curr) => [
      ...curr,
      { id: `ticket-${crypto.randomUUID()}`, label, hint: 'Mesure en centimètres.', zone: customZone },
    ])
    setCustomLabel('')
  }

  const handleSaveAsFormat = async (event: FormEvent) => {
    event.preventDefault()
    const clean = newFormatName.trim()
    if (!clean) { toast.error('Donnez un nom à ce format.'); return }
    if (selectedFields.length === 0) { toast.error('Sélectionnez au moins une mesure.'); return }
    setSavingFormat(true)
    try {
      await saveFormatAdmin({
        name: clean,
        garment: 'autre',
        fields: selectedFields,
        custom: true,
      })
      toast.success(`Format « ${clean} » enregistré dans Mes formats !`)
      setSaveFormatOpen(false)
      setNewFormatName('')
      setFormats(await fetchFormatsAdmin())
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Sauvegarde impossible.')
    } finally {
      setSavingFormat(false)
    }
  }

  // Message WhatsApp épuré : SANS liste des réseaux sociaux
  const buildMessage = (name: string, link: string, fields: MeasureDef[]) =>
    `Bonjour ${name},\n\nVoici votre fiche de mesures FamousOutfits (${fields.length} mesures) :\n${link}\n\nVous pouvez la remplir directement en ligne ou passer chez un tailleur proche pour noter les mesures et me les renvoyer ici.\n\nMerci pour votre confiance !`

  const create = async (event: FormEvent) => {
    event.preventDefault()
    if (!client.trim() || !contact.trim()) {
      toast.error('Renseignez le nom et le contact du client.')
      return
    }
    if (selectedFields.length === 0) {
      toast.error('Sélectionnez au moins une mesure pour ce ticket.')
      return
    }
    const chosenFormat = formats.find((f) => f.id === formatId)
    setBusy(true)
    try {
      const res = await createTicketAdmin({
        client: client.trim(),
        contact: contact.trim(),
        sexe,
        garment: chosenFormat?.garment ?? 'autre',
        formatId: chosenFormat?.id ?? null,
        formatName: chosenFormat?.name ?? 'Mesures sur mesure',
        fields: selectedFields,
      })
      setCreated({
        link: `${window.location.origin}/mesure/${res.token}`,
        client: res.client,
        contact: res.contact,
        formatName: chosenFormat?.name ?? 'Mesures sur mesure',
        fields: selectedFields,
        garment: chosenFormat?.garment ?? 'autre',
        sexe,
      })
      toast.success(`Fiche créée pour ${res.client} !`)
      setClient('')
      setContact('')
      await reload()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Création impossible.')
    } finally { setBusy(false) }
  }

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      toast.success('Lien copié !')
      setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1800)
    } catch {
      toast.error('Copie impossible sur ce navigateur.')
    }
  }

  const shareText = async (title: string, text: string, url: string) => {
    if (navigator.share) {
      try { await navigator.share({ title, text, url }); return } catch { /* ignore */ }
    }
    await copy(text, url)
  }

  const saveReal = async (ticketId: string) => {
    setSavingRealId(ticketId)
    try {
      await saveRealMeasurementsAdmin(ticketId, realDrafts[ticketId] ?? {})
      toast.success('Mesures réelles enregistrées.')
      await reload()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Sauvegarde impossible.')
    } finally { setSavingRealId(null) }
  }

  if (loading) return <div className="card p-6 text-sm text-muted">Chargement des tickets…</div>

  return (
    <div className="space-y-6">
      <AdminHelpGuide
        storageKey="tickets"
        heading="Comment créer une fiche de mesures pour un client ?"
        steps={HELP_STEPS}
      />

      <section className="card p-5 sm:p-6 space-y-5">
        <div className="flex items-start gap-3">
          <span className="w-11 h-11 rounded-2xl bg-cream text-terracotta grid place-items-center shrink-0">
            <UserRound size={20} />
          </span>
          <div>
            <h2 className="font-display text-3xl font-bold leading-none">Nouveau ticket de mesure</h2>
            <p className="text-xs text-muted mt-1">{MEASURE_NOTE}</p>
          </div>
        </div>

        <form onSubmit={(e) => void create(e)} className="space-y-5">
          <div data-tour="ticket-client" className="grid sm:grid-cols-3 gap-3">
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

          {formats.length > 0 && (
            <label className="block text-sm font-semibold">
              Charger un modèle réutilisable (optionnel)
              <select className="input mt-1" value={formatId} onChange={(e) => applyFormat(e.target.value)}>
                <option value="">Sélection manuelle depuis mon cahier…</option>
                {formats.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — {item.fields.length} mesures
                  </option>
                ))}
              </select>
            </label>
          )}

          {/* Sélection depuis le cahier de patronage (Femme & Homme coupe locale) */}
          <div data-tour="ticket-measures" className="bg-cream rounded-2xl p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold">
                Sélectionner les mesures à demander
                {sexe === 'Homme' ? ' (Homme)' : sexe === 'Femme' ? ' (Femme)' : ' (Femme & Homme)'}
              </span>
              <span className="chip bg-surface text-terracotta">{selectedFields.length} choisie(s)</span>
            </div>

            {visibleGroups.map((group) => (
              <div key={group.id} className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-terracotta">{group.title}</p>
                  <span className="text-[11px] text-muted">{group.subtitle}</span>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {group.items.map((measure) => {
                    const checked = selectedIds.has(measure.id)
                    return (
                      <label
                        key={measure.id}
                        className={`flex items-center gap-2 min-h-11 px-3 py-1.5 rounded-xl border text-sm cursor-pointer transition ${
                          checked ? 'border-terracotta bg-surface font-semibold' : 'border-transparent bg-surface/65 text-muted'
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="w-4 h-4 accent-terracotta shrink-0"
                          checked={checked}
                          onChange={() => toggleCatalogMeasure(measure)}
                        />
                        <span className="truncate">{measure.label}</span>
                      </label>
                    )
                  })}
                </div>
              </div>
            ))}

            {/* Ajout libre */}
            <div className="border-t border-line/70 pt-3 flex flex-col sm:flex-row gap-2">
              <input
                className="input"
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                placeholder="Ajouter une autre mesure libre…"
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomField() } }}
              />
              <select className="input sm:w-32" aria-label="Zone" value={customZone} onChange={(e) => setCustomZone(e.target.value as 'haut' | 'bas')}>
                <option value="haut">Haut</option>
                <option value="bas">Bas</option>
              </select>
              <button type="button" className="btn btn-outline shrink-0" onClick={addCustomField}><Plus size={16} />Ajouter</button>
            </div>
          </div>

          {/* Mesures incluses : éditables & supprimables */}
          {selectedFields.length > 0 && (
            <div className="card p-4 space-y-3 bg-surface">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-sm">Mesures incluses dans ce ticket ({selectedFields.length})</h3>
                <button
                  type="button"
                  onClick={() => {
                    setNewFormatName(formats.find((f) => f.id === formatId)?.name ?? '')
                    setSaveFormatOpen(true)
                  }}
                  className="btn btn-outline !min-h-10 !px-3 text-xs text-terracotta border-terracotta/40"
                >
                  <BookmarkPlus size={14} />Enregistrer comme format
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {selectedFields.map((field) => {
                  const isEditing = editingFieldId === field.id
                  return (
                    <div key={field.id} className="flex items-center gap-2 min-h-11 px-3 py-1.5 rounded-xl border border-line bg-cream/60 text-sm">
                      {isEditing ? (
                        <div className="flex items-center gap-1 flex-1 min-w-0">
                          <input
                            className="input !min-h-8 !py-1 !px-2 text-xs flex-1 min-w-0"
                            value={editingLabelValue}
                            onChange={(e) => setEditingLabelValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') { e.preventDefault(); saveEditField(field.id) }
                              if (e.key === 'Escape') setEditingFieldId(null)
                            }}
                          />
                          <button type="button" aria-label="Valider" onClick={() => saveEditField(field.id)} className="w-8 h-8 rounded-lg grid place-items-center text-emerald-700 hover:bg-surface cursor-pointer shrink-0">
                            <Check size={14} />
                          </button>
                          <button type="button" aria-label="Annuler" onClick={() => setEditingFieldId(null)} className="w-8 h-8 rounded-lg grid place-items-center text-muted hover:bg-surface cursor-pointer shrink-0">
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="truncate flex-1 font-medium">{field.label}</span>
                          <button type="button" aria-label={`Modifier ${field.label}`} onClick={() => startEditField(field)} className="w-8 h-8 rounded-lg grid place-items-center text-muted hover:text-terracotta hover:bg-surface cursor-pointer shrink-0">
                            <Pencil size={13} />
                          </button>
                          <button type="button" aria-label={`Retirer ${field.label}`} onClick={() => setSelectedFields((curr) => curr.filter((i) => i.id !== field.id))} className="w-8 h-8 rounded-lg grid place-items-center text-muted hover:text-red-600 hover:bg-surface cursor-pointer shrink-0">
                            <Trash2 size={13} />
                          </button>
                        </>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <button data-tour="ticket-submit" className="btn btn-primary w-full" type="submit" disabled={busy}>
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
                onClick={() => {
                  downloadTicketPdf({ client: created.client, sexe: created.sexe, contact: created.contact, garment: created.garment, formatName: created.formatName, fields: created.fields, submittedAt: null, declared: {} })
                  toast.success('PDF téléchargé.')
                }}
              >
                <Download size={14} />PDF
              </button>
              <button
                type="button"
                className="btn btn-outline !px-2 text-xs"
                onClick={() => {
                  downloadFormatImage(`${created.client} — ${created.formatName}`, `${created.fields.length} mesures requises`, created.fields)
                  toast.success('Image téléchargée.')
                }}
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

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h3 className="font-display text-3xl font-bold">Mes tickets ({tickets.length})</h3>
            {pendingReturnsCount > 0 && (
              <span className="chip bg-blue-100 text-blue-800 inline-flex items-center gap-1">
                <Bell size={12} />{pendingReturnsCount} retour{pendingReturnsCount > 1 ? 's' : ''}
              </span>
            )}
          </div>
          {tickets.length > 5 && (
            <button
              type="button"
              onClick={() => setShowAllTickets((s) => !s)}
              className="btn btn-outline !min-h-9 !px-3 text-xs"
            >
              {showAllTickets ? 'Réduire à 5' : `Voir tous (${filteredTickets.length})`}
            </button>
          )}
        </div>

        {pendingReturnsCount > 0 && (
          <div className="card p-3.5 border border-blue-200 bg-blue-50/80 text-blue-950 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm">
              <span className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 grid place-items-center shrink-0">
                <Bell size={16} />
              </span>
              <p>
                <strong>{pendingReturnsCount} nouveau{pendingReturnsCount > 1 ? 'x' : ''} retour{pendingReturnsCount > 1 ? 's' : ''} client</strong> à vérifier et valider.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('rempli')
                setShowAllTickets(true)
              }}
              className="btn bg-blue-600 text-white hover:bg-blue-700 !min-h-9 !px-3 text-xs shrink-0"
            >
              Voir les retours
            </button>
          </div>
        )}

        {tickets.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {([
              { id: 'all', label: `Tous (${tickets.length})` },
              { id: 'rempli', label: `Retours reçus (${pendingReturnsCount})` },
              { id: 'cree', label: `En attente (${tickets.filter((t) => t.status === 'cree').length})` },
              { id: 'verifie', label: `Vérifiés (${tickets.filter((t) => t.status === 'verifie').length})` },
            ] as const).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => { setStatusFilter(pill.id); setShowAllTickets(false) }}
                className={`chip cursor-pointer transition ${
                  statusFilter === pill.id ? 'bg-terracotta text-white chat-bubble-user' : 'bg-cream text-muted hover:text-ink'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        )}

        {filteredTickets.length === 0 ? (
          <div className="card p-6 text-center text-muted text-sm">
            {tickets.length === 0 ? 'Aucun ticket créé pour le moment.' : 'Aucun ticket dans ce filtre.'}
          </div>
        ) : (
          <div className="space-y-4">
            <BulkActionBar
              totalCount={visibleTickets.length}
              selectedCount={selectedTicketIds.size}
              onToggleAll={toggleAllVisibleTickets}
              onClear={() => setSelectedTicketIds(new Set())}
            >
              <button type="button" disabled={bulkBusy} className="btn btn-outline !min-h-8 !px-3 text-xs" onClick={() => void runBulkVerifyTickets()}>
                <Check size={13} />Marquer vérifié
              </button>
              <button type="button" disabled={bulkBusy} className="btn btn-outline !min-h-8 !px-3 text-xs text-terracotta" onClick={() => setConfirmBulkDelete(true)}>
                <Trash2 size={13} />Supprimer
              </button>
            </BulkActionBar>
            {visibleTickets.map((ticket) => {
              const status = STATUS[ticket.status]
              const StatusIcon = status.icon
              const link = `${window.location.origin}/mesure/${ticket.token}`
              const realMap = realDrafts[ticket.id] ?? {}
              const msg = buildMessage(ticket.client, link, ticket.fields)
              const isNewReturn = ticket.status === 'rempli'
              const isSelected = selectedTicketIds.has(ticket.id)
              return (
                <article key={ticket.id} className={`card p-5 space-y-3 ${isSelected ? 'border-terracotta ring-1 ring-terracotta/30' : isNewReturn ? 'border-blue-300 ring-1 ring-blue-200' : ''}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <label className="pt-1.5 shrink-0 cursor-pointer">
                        <input
                          type="checkbox"
                          className="w-4 h-4 accent-terracotta"
                          checked={isSelected}
                          onChange={() => toggleSelectTicket(ticket.id)}
                          aria-label={`Sélectionner le ticket de ${ticket.client}`}
                        />
                      </label>
                      <div>
                        <h4 className="font-display text-2xl font-bold">{ticket.client}</h4>
                        <p className="text-xs text-muted">{ticket.contact} · {ticket.sexe} · {ticket.fields.length} mesures</p>
                        <p className="text-[11px] text-muted mt-0.5">
                          Créé le {formatLocalDate(ticket.createdAt)} · expire le {formatLocalDate(ticket.expiresAt)}
                        </p>
                      </div>
                    </div>
                    <span className={`chip shrink-0 ${status.className}`}><StatusIcon size={13} />{status.label}</span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn btn-outline !px-3 text-xs" onClick={() => void copy(link, ticket.id)}>
                      {copiedKey === ticket.id ? <><Check size={14} />Copié</> : <><Copy size={14} />Lien</>}
                    </button>
                    <button type="button" className="btn btn-outline !px-3 text-xs" onClick={() => { downloadTicketPdf({ ...ticket, real: realMap }); toast.success('PDF téléchargé.') }}>
                      <Download size={14} />PDF
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline !px-3 text-xs"
                      onClick={() => {
                        downloadFormatImage(`${ticket.client} — ${ticket.formatName}`, `${ticket.fields.length} mesures`, ticket.fields, ticket.declared)
                        toast.success('Image téléchargée.')
                      }}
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
                      <button
                        type="button"
                        className="btn btn-primary !px-3 text-xs"
                        onClick={() => void setTicketStatusAdmin(ticket.id, 'verifie').then(() => { recordAudit('ticket_verified', 'ticket', ticket.client); toast.success('Ticket marqué vérifié.'); return reload() })}
                      >
                        <Check size={14} />Vérifié
                      </button>
                    )}
                    {ticket.status === 'verifie' && (
                      <button
                        type="button"
                        className="btn btn-primary !px-3 text-xs"
                        onClick={() => { setConvertStep(1); setConvertTicket(ticket) }}
                      >
                        <UserPlus size={14} />Transformer en client
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`Supprimer le ticket de ${ticket.client}`}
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
                        <Save size={16} />{savingRealId === ticket.id ? 'Enregistrement…' : 'Enregistrer les mesures réelles'}
                      </button>
                    </div>
                  )}
                </article>
              )
            })}
            {filteredTickets.length > 5 && (
              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => setShowAllTickets((s) => !s)}
                  className="btn btn-outline !px-5 text-sm"
                >
                  {showAllTickets
                    ? 'Réduire l’affichage (5 derniers)'
                    : `Voir tous les tickets (${filteredTickets.length})`}
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Modal pour enregistrer la sélection du ticket comme format réutilisable */}
      {saveFormatOpen && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-[130] h-dvh w-full bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setSaveFormatOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Enregistrer comme format réutilisable"
          >
            <form
              onSubmit={(e) => void handleSaveAsFormat(e)}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-ivory border border-line rounded-[28px] p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="chip bg-cream text-terracotta">Modèle réutilisable</p>
                  <h3 className="font-display text-3xl font-bold mt-2">Enregistrer comme format</h3>
                </div>
                <button type="button" onClick={() => setSaveFormatOpen(false)} aria-label="Fermer" className="w-10 h-10 rounded-full grid place-items-center hover:bg-cream cursor-pointer">
                  <X size={19} />
                </button>
              </div>
              <p className="text-xs text-muted">
                Les {selectedFields.length} mesures actuellement choisies seront sauvegardées dans « Mes formats » pour les réutiliser facilement.
              </p>
              <label className="block text-sm font-semibold">
                Nom du format
                <input
                  className="input mt-1"
                  value={newFormatName}
                  onChange={(e) => setNewFormatName(e.target.value)}
                  placeholder="Ex. Tenue homme coupe locale"
                  required
                />
              </label>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button type="button" className="btn btn-outline text-sm" onClick={() => setSaveFormatOpen(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary text-sm" disabled={savingFormat}>
                  {savingFormat ? 'Enregistrement…' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}

      {convertTicket && convertStep === 1 && (
        <ConfirmModal
          title="Transformer en fiche client ?"
          message={`Voulez-vous créer une fiche client pour « ${convertTicket.client} » (${convertTicket.sexe}) avec ses ${convertTicket.fields.length} mesures préremplies ?`}
          confirmLabel="Continuer"
          onCancel={() => setConvertTicket(null)}
          onConfirm={() => setConvertStep(2)}
        />
      )}

      {convertTicket && convertStep === 2 && (
        <ConfirmModal
          title="Double confirmation"
          message={`J’espère que le client « ${convertTicket.client} » n’existe pas déjà dans votre carnet « Mes clientes » afin d’éviter les doublons. Confirmer la création ?`}
          confirmLabel="Oui, créer la fiche"
          busy={converting}
          onCancel={() => setConvertTicket(null)}
          onConfirm={() => {
            setConverting(true)
            const realMap = realDrafts[convertTicket.id] ?? {}
            const measurements = convertTicket.fields.map((f) => ({
              id: f.id,
              label: f.label,
              value: (realMap[f.id] || convertTicket.declared[f.id] || '').trim(),
            }))
            void saveClientAdmin({
              name: convertTicket.client,
              contact: convertTicket.contact,
              sexe: convertTicket.sexe,
              notes: `Créé depuis le ticket du ${formatLocalDate(convertTicket.createdAt)}.`,
              measurements,
            })
              .then(() => {
                recordAudit('client_created_from_ticket', 'client', convertTicket.client, {
                  ticketId: convertTicket.id,
                  measures: measurements.length,
                })
                toast.success(`Fiche client créée pour « ${convertTicket.client} » !`)
                setConvertTicket(null)
              })
              .catch((c) => toast.error(c instanceof Error ? c.message : 'Création impossible.'))
              .finally(() => setConverting(false))
          }}
        />
      )}

      {confirmBulkDelete && (
        <ConfirmModal
          title={`Supprimer ${selectedTicketIds.size} ticket(s) ?`}
          message="Toutes les fiches de mesures sélectionnées seront définitivement supprimées."
          confirmLabel="Supprimer tout"
          busy={bulkBusy}
          onCancel={() => setConfirmBulkDelete(false)}
          onConfirm={() => void runBulkDeleteTickets()}
        />
      )}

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
              .then(() => {
                recordAudit('ticket_deleted', 'ticket', pendingDelete.client)
                toast.success(`Ticket de « ${pendingDelete.client} » supprimé.`)
                setPendingDelete(null)
                return reload()
              })
              .catch((c) => toast.error(c instanceof Error ? c.message : 'Suppression impossible.'))
              .finally(() => setDeleting(false))
          }}
        />
      )}
    </div>
  )
}
