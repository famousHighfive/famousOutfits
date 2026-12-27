import { ArrowRight, Check, Download, FileImage, FileText, Layers, LayoutGrid, List, Pencil, Plus, Ruler, Share2, Trash2, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { MEASURE_GROUPS, MEASURE_NOTE, type GarmentType, type MeasureDef } from '../config/measures'
import { downloadFormatImage, downloadTicketPdf } from '../lib/pdf'
import { deleteFormatAdmin, fetchFormatsAdmin, saveFormatAdmin, type MeasurementFormat } from '../lib/store'
import AdminHelpGuide from './AdminHelpGuide'
import ConfirmModal from './ConfirmModal'
import ModalPortal from './ModalPortal'
import { useToast } from './ToastProvider'

const HELP_STEPS = [
  { title: 'Qu’est-ce qu’un format ?', text: 'C’est un modèle de mesures réutilisable (ex. Tenue homme locale, Robe femme…). Créez-le une seule fois.', target: '[data-tour="format-header"]' },
  { title: 'Choisir la vue & créer', text: 'Basculez entre grille et liste, ou cliquez sur Nouveau pour créer votre modèle.', target: '[data-tour="format-actions"]' },
  { title: 'Réutiliser en 1 clic', text: 'Cliquez sur un format pour le télécharger (PDF / Image), le partager ou l’utiliser pour un ticket client.', target: '[data-tour="format-list"]' },
]

function FormatForm({
  format,
  onDone,
  onCancel,
}: {
  format?: MeasurementFormat
  onDone: () => void
  onCancel: () => void
}) {
  const toast = useToast()
  const [name, setName] = useState(format?.name ?? '')
  const [garment] = useState<GarmentType>(format?.garment ?? 'autre')
  const [fields, setFields] = useState<MeasureDef[]>(format?.fields.map((f) => ({ ...f })) ?? [])
  const [customLabel, setCustomLabel] = useState('')
  const [customZone, setCustomZone] = useState<'haut' | 'bas'>('haut')
  const [busy, setBusy] = useState(false)

  const selectedIds = new Set(fields.map((f) => f.id))

  const toggleCatalogField = (measure: MeasureDef) => {
    setFields((current) =>
      selectedIds.has(measure.id)
        ? current.filter((item) => item.id !== measure.id)
        : [...current, { ...measure }],
    )
  }

  const addCustomField = () => {
    const label = customLabel.trim()
    if (!label) return
    setFields((current) => [
      ...current,
      { id: `custom-${crypto.randomUUID()}`, label, hint: 'Mesure en centimètres.', zone: customZone },
    ])
    setCustomLabel('')
  }

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) { toast.error('Donnez un nom clair à ce format.'); return }
    if (fields.length === 0) { toast.error('Cochez au moins une mesure.'); return }
    setBusy(true)
    try {
      await saveFormatAdmin({
        id: format?.id,
        name: name.trim(),
        garment,
        fields,
        custom: true,
      })
      toast.success(format ? 'Format mis à jour.' : 'Format réutilisable enregistré.')
      onDone()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Enregistrement impossible.')
    } finally { setBusy(false) }
  }

  return (
    <form onSubmit={(e) => void save(e)} className="card p-5 sm:p-6 space-y-5 animate-fade-up">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-3xl font-bold">{format ? 'Modifier le format' : 'Nouveau modèle réutilisable'}</h3>
          <p className="text-sm text-muted mt-1">{MEASURE_NOTE}</p>
        </div>
        <button type="button" className="btn btn-outline text-sm shrink-0" onClick={onCancel}><X size={15} />Annuler</button>
      </div>

      <label className="block text-sm font-semibold">
        Nom du modèle réutilisable
        <input className="input mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Coupe locale homme, Tenue femme complète…" required />
      </label>

      <section className="space-y-4">
        <h4 className="font-semibold flex items-center gap-2"><Ruler size={17} className="text-terracotta" />Mesures de votre cahier</h4>
        {MEASURE_GROUPS.map((group) => (
          <div key={group.id} className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-terracotta">{group.title}</p>
              <span className="text-[11px] text-muted">{group.subtitle}</span>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {group.items.map((measure) => {
                const checked = selectedIds.has(measure.id)
                return (
                  <label
                    key={measure.id}
                    className={`flex items-center gap-2.5 min-h-11 px-3 py-2 rounded-xl border cursor-pointer transition text-sm ${
                      checked ? 'border-terracotta bg-cream font-semibold' : 'border-line bg-surface'
                    }`}
                  >
                    <input type="checkbox" className="w-4 h-4 accent-terracotta shrink-0" checked={checked} onChange={() => toggleCatalogField(measure)} />
                    <span className="truncate">{measure.label}</span>
                  </label>
                )
              })}
            </div>
          </div>
        ))}
      </section>

      <section className="bg-cream rounded-2xl p-4 space-y-3">
        <h4 className="font-semibold text-sm">Ajouter une autre mesure libre</h4>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            className="input"
            value={customLabel}
            onChange={(e) => setCustomLabel(e.target.value)}
            placeholder="Ex. Tour de cheville, fente…"
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomField() } }}
          />
          <select className="input sm:w-32" aria-label="Zone" value={customZone} onChange={(e) => setCustomZone(e.target.value as 'haut' | 'bas')}>
            <option value="haut">Haut</option>
            <option value="bas">Bas</option>
          </select>
          <button type="button" className="btn btn-outline shrink-0" onClick={addCustomField}><Plus size={16} />Ajouter</button>
        </div>
      </section>

      <section>
        <h4 className="font-semibold text-sm mb-2">Mesures choisies ({fields.length})</h4>
        {fields.length === 0 ? (
          <p className="text-sm text-muted">Aucune mesure sélectionnée pour l’instant.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {fields.map((field) => (
              <span key={field.id} className="chip bg-cream text-ink min-h-10">
                <Check size={13} className="text-terracotta" />
                {field.label}
                <button type="button" aria-label={`Retirer ${field.label}`} className="ml-1 w-6 h-6 grid place-items-center text-muted hover:text-terracotta cursor-pointer" onClick={() => setFields((curr) => curr.filter((item) => item.id !== field.id))}>
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>
        )}
      </section>

      <button className="btn btn-primary w-full" type="submit" disabled={busy}>
        {busy ? 'Enregistrement…' : 'Enregistrer ce modèle réutilisable'}
      </button>
    </form>
  )
}

export default function MeasurementFormatsAdmin({
  onUseFormat,
}: {
  onUseFormat: (formatId: string) => void
}) {
  const toast = useToast()
  const [formats, setFormats] = useState<MeasurementFormat[]>([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [activeFormat, setActiveFormat] = useState<MeasurementFormat | null>(null)
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [pendingDelete, setPendingDelete] = useState<MeasurementFormat | null>(null)
  const [deleting, setDeleting] = useState(false)

  const reload = async () => {
    try { setFormats(await fetchFormatsAdmin()) }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : 'Chargement impossible.') }
    finally { setLoading(false) }
  }

  useEffect(() => {
    void reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const shareFormat = async (format: MeasurementFormat) => {
    const text =
      `FamousOutfits — Mesures à prendre (${format.name}) :\n` +
      format.fields.map((f) => `- ${f.label} : ____ cm`).join('\n') +
      `\n\n${MEASURE_NOTE}`
    if (navigator.share) {
      try { await navigator.share({ title: `Mesures — ${format.name}`, text }); return } catch { /* cancel */ }
    }
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Liste de mesures copiée !')
    } catch {
      toast.error('Copie impossible sur ce navigateur.')
    }
  }

  const downloadBlankPdf = (format: MeasurementFormat) => {
    downloadTicketPdf({
      client: '',
      sexe: 'Non précisé',
      garment: format.garment,
      formatName: format.name,
      fields: format.fields,
      submittedAt: null,
      declared: {},
    })
    toast.success('PDF vierge téléchargé.')
  }

  const downloadBlankImage = (format: MeasurementFormat) => {
    downloadFormatImage(
      format.name,
      `${format.fields.length} mesures à relever`,
      format.fields,
    )
    toast.success('Image de la fiche téléchargée.')
  }

  if (loading) return <div className="card p-6 text-sm text-muted">Chargement de vos formats…</div>

  if (editing) {
    const format = editing === 'new' ? undefined : formats.find((item) => item.id === editing)
    return (
      <FormatForm
        key={editing}
        format={format}
        onDone={() => { setEditing(null); void reload() }}
        onCancel={() => setEditing(null)}
      />
    )
  }

  return (
    <section className="space-y-5">
      <AdminHelpGuide
        storageKey="formats"
        heading="À quoi servent mes formats réutilisables ?"
        steps={HELP_STEPS}
      />

      <div data-tour="format-header" className="card p-5 bg-cream border-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-3xl font-bold">Mes formats (modèles réutilisables)</h2>
          <p className="text-sm text-muted leading-relaxed max-w-xl">
            Préparez vos listes de mesures types une seule fois, puis réutilisez-les pour créer un ticket client ou partager une fiche vierge en un clic.
          </p>
        </div>
        <div data-tour="format-actions" className="flex items-center gap-2 shrink-0">
          <div className="inline-flex border border-line bg-surface rounded-full p-0.5" role="group" aria-label="Mode d'affichage">
            <button type="button" onClick={() => setView('grid')} aria-label="Vue grille" className={`w-9 h-9 rounded-full grid place-items-center cursor-pointer ${view === 'grid' ? 'bg-terracotta text-white chat-bubble-user' : 'text-muted'}`}>
              <LayoutGrid size={16} />
            </button>
            <button type="button" onClick={() => setView('list')} aria-label="Vue liste" className={`w-9 h-9 rounded-full grid place-items-center cursor-pointer ${view === 'list' ? 'bg-terracotta text-white chat-bubble-user' : 'text-muted'}`}>
              <List size={16} />
            </button>
          </div>
          <button type="button" className="btn btn-primary !px-3.5 text-sm" onClick={() => setEditing('new')}>
            <Plus size={16} />Nouveau
          </button>
        </div>
      </div>

      {formats.length === 0 ? (
        <div className="card p-8 text-center space-y-3 border-dashed">
          <Layers size={30} className="mx-auto text-terracotta" strokeWidth={1.5} />
          <h3 className="font-display text-2xl font-bold">Aucun modèle réutilisable</h3>
          <p className="text-sm text-muted">Créez un format depuis votre cahier (ou enregistrez un ticket comme format).</p>
          <button type="button" className="btn btn-primary inline-flex text-sm" onClick={() => setEditing('new')}>
            <Plus size={16} />Créer mon premier format
          </button>
        </div>
      ) : (
        <div data-tour="format-list" className={view === 'grid' ? 'grid sm:grid-cols-2 lg:grid-cols-3 gap-4' : 'grid gap-3'}>
          {formats.map((format) => (
            <button
              key={format.id}
              type="button"
              onClick={() => setActiveFormat(format)}
              className={`card hover-lift text-left p-5 cursor-pointer transition hover:border-terracotta ${
                view === 'list' ? 'flex items-center gap-4' : 'flex flex-col justify-between gap-4'
              }`}
            >
              <div className={view === 'list' ? 'flex items-center gap-4 flex-1 min-w-0' : 'space-y-3'}>
                <span className="w-11 h-11 rounded-2xl bg-cream text-terracotta grid place-items-center shrink-0">
                  <Layers size={20} />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-2xl font-bold leading-tight">{format.name}</h3>
                  <p className="text-xs text-muted mt-1">
                    {format.fields.length} mesure{format.fields.length > 1 ? 's' : ''} · modèle réutilisable
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-terracotta shrink-0">
                Ouvrir<ArrowRight size={14} />
              </span>
            </button>
          ))}
        </div>
      )}

      {activeFormat && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-[120] h-dvh w-full bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setActiveFormat(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`Détails du format ${activeFormat.name}`}
          >
            <div
              className="w-full max-w-lg bg-ivory border border-line rounded-[28px] p-6 shadow-2xl space-y-5 max-h-[88dvh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="chip bg-cream text-terracotta">Modèle réutilisable</p>
                  <h3 className="font-display text-3xl font-bold mt-2">{activeFormat.name}</h3>
                  <p className="text-xs text-muted mt-0.5">{activeFormat.fields.length} mesures requises</p>
                </div>
                <button type="button" onClick={() => setActiveFormat(null)} aria-label="Fermer" className="w-10 h-10 rounded-full grid place-items-center hover:bg-cream cursor-pointer">
                  <X size={20} />
                </button>
              </div>

              <div className="bg-surface border border-line rounded-2xl p-4 divide-y divide-line/60">
                {activeFormat.fields.map((field) => (
                  <div key={field.id} className="py-2 flex items-center justify-between gap-3 text-sm">
                    <span className="font-semibold">{field.label}</span>
                    <span className="text-xs text-muted uppercase">{field.zone}</span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="btn btn-primary w-full"
                onClick={() => {
                  const id = activeFormat.id
                  setActiveFormat(null)
                  onUseFormat(id)
                }}
              >
                Utiliser ce modèle pour un ticket
                <ArrowRight size={16} />
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button type="button" className="btn btn-outline !px-2 text-xs" onClick={() => downloadBlankPdf(activeFormat)}>
                  <FileText size={14} />PDF
                </button>
                <button type="button" className="btn btn-outline !px-2 text-xs" onClick={() => downloadBlankImage(activeFormat)}>
                  <FileImage size={14} />Image
                </button>
                <button type="button" className="btn btn-outline !px-2 text-xs" onClick={() => void shareFormat(activeFormat)}>
                  <Share2 size={14} />Partager
                </button>
              </div>

              <div className="flex flex-wrap justify-between gap-2 border-t border-line pt-4">
                <button
                  type="button"
                  className="btn btn-outline !px-3 text-xs"
                  onClick={() => { setEditing(activeFormat.id); setActiveFormat(null) }}
                >
                  <Pencil size={14} />Modifier
                </button>
                <button
                  type="button"
                  className="btn btn-outline !px-3 text-xs text-terracotta"
                  onClick={() => {
                    const target = activeFormat
                    setActiveFormat(null)
                    setPendingDelete(target)
                  }}
                >
                  <Trash2 size={14} />Supprimer
                </button>
              </div>

              <p className="text-[11px] text-muted flex items-center gap-1.5">
                <Download size={13} />La fiche vierge peut être remise à un tailleur proche.
              </p>
            </div>
          </div>
        </ModalPortal>
      )}

      {pendingDelete && (
        <ConfirmModal
          title="Supprimer ce format ?"
          message={`Le modèle « ${pendingDelete.name} » sera supprimé. Les tickets déjà créés conservent leurs mesures.`}
          confirmLabel="Supprimer"
          busy={deleting}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            setDeleting(true)
            void deleteFormatAdmin(pendingDelete.id)
              .then(() => {
                toast.success(`Format « ${pendingDelete.name} » supprimé.`)
                setPendingDelete(null)
                return reload()
              })
              .catch((c) => toast.error(c instanceof Error ? c.message : 'Suppression impossible.'))
              .finally(() => setDeleting(false))
          }}
        />
      )}
    </section>
  )
}
