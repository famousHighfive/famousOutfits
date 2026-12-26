import { ArrowRight, Check, Download, FileImage, FileText, Layers, LayoutGrid, List, Pencil, Plus, Ruler, Share2, Trash2, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { GARMENT_LABELS, MEASURE_CATALOG, type GarmentType, type MeasureDef } from '../config/measures'
import { downloadFormatImage, downloadTicketPdf } from '../lib/pdf'
import { deleteFormatAdmin, fetchFormatsAdmin, saveFormatAdmin, type MeasurementFormat } from '../lib/store'
import ConfirmModal from './ConfirmModal'
import ModalPortal from './ModalPortal'

function FormatForm({
  format,
  onDone,
  onCancel,
}: {
  format?: MeasurementFormat
  onDone: () => void
  onCancel: () => void
}) {
  const [name, setName] = useState(format?.name ?? '')
  const [garment, setGarment] = useState<GarmentType>(format?.garment ?? 'haut')
  const [fields, setFields] = useState<MeasureDef[]>(format?.fields.map((f) => ({ ...f })) ?? [])
  const [customLabel, setCustomLabel] = useState('')
  const [customZone, setCustomZone] = useState<'haut' | 'bas'>('bas')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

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
    if (!name.trim()) { setError('Donnez un nom clair à ce format (ex. Chemise homme).'); return }
    if (fields.length === 0) { setError('Sélectionnez au moins une mesure.'); return }
    setBusy(true); setError('')
    try {
      await saveFormatAdmin({
        id: format?.id,
        name: name.trim(),
        garment,
        fields,
        custom: format ? format.custom : true,
      })
      onDone()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Enregistrement impossible.')
    } finally { setBusy(false) }
  }

  return (
    <form onSubmit={(e) => void save(e)} className="card p-5 sm:p-6 space-y-5 animate-fade-up">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-3xl font-bold">{format ? 'Modifier le format' : 'Nouveau format de mesures'}</h3>
          <p className="text-sm text-muted mt-1">Créez votre modèle une fois, réutilisez-le pour chaque client.</p>
        </div>
        <button type="button" className="btn btn-outline text-sm shrink-0" onClick={onCancel}><X size={15} />Annuler</button>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm font-semibold">
          Nom du format
          <input className="input mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Chemise homme, Robe bomba, Agavo…" required />
        </label>
        <label className="text-sm font-semibold">
          Type de vêtement
          <select className="input mt-1" value={garment} onChange={(e) => setGarment(e.target.value as GarmentType)}>
            {(Object.keys(GARMENT_LABELS) as GarmentType[]).map((key) => (
              <option key={key} value={key}>{GARMENT_LABELS[key]}</option>
            ))}
          </select>
        </label>
      </div>

      <section className="space-y-2.5">
        <h4 className="font-semibold flex items-center gap-2"><Ruler size={17} className="text-terracotta" />Cochez les mesures requises</h4>
        <div className="grid sm:grid-cols-2 gap-2">
          {MEASURE_CATALOG.map((measure) => {
            const checked = selectedIds.has(measure.id)
            return (
              <label key={measure.id} className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition ${checked ? 'border-terracotta bg-cream' : 'border-line bg-surface'}`}>
                <input type="checkbox" className="mt-0.5 w-4 h-4 accent-terracotta" checked={checked} onChange={() => toggleCatalogField(measure)} />
                <span>
                  <span className="text-sm font-semibold block">{measure.label}</span>
                  <span className="text-xs text-muted block mt-0.5">{measure.hint}</span>
                </span>
              </label>
            )
          })}
        </div>
      </section>

      <section className="bg-cream rounded-2xl p-4 space-y-3">
        <h4 className="font-semibold">Ajouter une autre mesure libre</h4>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            className="input"
            value={customLabel}
            onChange={(e) => setCustomLabel(e.target.value)}
            placeholder="Ex. Tour de cheville, hauteur fente…"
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
        <h4 className="font-semibold mb-2">Mesures choisies ({fields.length})</h4>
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

      {error && <p className="text-sm text-terracotta" role="alert">{error}</p>}
      <button className="btn btn-primary w-full" type="submit" disabled={busy}>
        {busy ? 'Enregistrement…' : 'Enregistrer ce format'}
      </button>
    </form>
  )
}

export default function MeasurementFormatsAdmin({
  onUseFormat,
}: {
  onUseFormat: (formatId: string) => void
}) {
  const [formats, setFormats] = useState<MeasurementFormat[]>([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [activeFormat, setActiveFormat] = useState<MeasurementFormat | null>(null)
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [pendingDelete, setPendingDelete] = useState<MeasurementFormat | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [sharedMsg, setSharedMsg] = useState('')
  const [error, setError] = useState('')

  const reload = async () => {
    setError('')
    try { setFormats(await fetchFormatsAdmin()) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Chargement impossible.') }
    finally { setLoading(false) }
  }

  useEffect(() => { void reload() }, [])

  const shareFormat = async (format: MeasurementFormat) => {
    const text =
      `FamousOutfits — Mesures requises (${format.name}) :\n` +
      format.fields.map((f) => `- ${f.label} : ____ cm`).join('\n') +
      '\n\nPassez chez un tailleur près de chez vous pour noter ces mesures et renvoyez-les nous.'
    if (navigator.share) {
      try { await navigator.share({ title: `Mesures — ${format.name}`, text }); return } catch { /* cancel */ }
    }
    try {
      await navigator.clipboard.writeText(text)
      setSharedMsg('Liste copiée ! Prête à coller sur WhatsApp.')
      setTimeout(() => setSharedMsg(''), 2200)
    } catch { /* ignore */ }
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
  }

  const downloadBlankImage = (format: MeasurementFormat) => {
    downloadFormatImage(
      format.name,
      `${format.fields.length} mesures requises · ${GARMENT_LABELS[format.garment]}`,
      format.fields,
    )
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
      {/* Bandeau d'accueil clair */}
      <div className="card p-5 bg-cream border-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-3xl font-bold">Mes formats</h2>
          <p className="text-sm text-muted leading-relaxed max-w-xl">
            Cliquez sur un format pour voir les mesures requises, le télécharger en PDF/Image, le partager ou créer un ticket pour un client éloigné.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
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

      {error && <p className="card p-3 text-sm text-terracotta" role="alert">{error}</p>}

      {formats.length === 0 ? (
        <div className="card p-8 text-center space-y-3 border-dashed">
          <Layers size={30} className="mx-auto text-terracotta" strokeWidth={1.5} />
          <h3 className="font-display text-2xl font-bold">Aucun format pour le moment</h3>
          <p className="text-sm text-muted">Créez votre premier format de mesures (ex. Chemise homme, Robe bomba, Agavo…).</p>
          <button type="button" className="btn btn-primary inline-flex text-sm" onClick={() => setEditing('new')}>
            <Plus size={16} />Créer mon premier format
          </button>
        </div>
      ) : (
      <div className={view === 'grid' ? 'grid sm:grid-cols-2 lg:grid-cols-3 gap-4' : 'grid gap-3'}>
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
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-2xl font-bold leading-tight">{format.name}</h3>
                </div>
                <p className="text-xs text-muted mt-1">
                  {format.fields.length} mesure{format.fields.length > 1 ? 's' : ''} requise{format.fields.length > 1 ? 's' : ''} · {GARMENT_LABELS[format.garment]}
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

      {/* Modal détail d'un format */}
      {activeFormat && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-[110] h-dvh w-screen bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setActiveFormat(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`Détails du format ${activeFormat.name}`}
          >
            <div
              className="w-full max-w-lg bg-ivory border border-line rounded-[28px] p-6 shadow-2xl space-y-5 max-h-[88dvh] overflow-y-auto animate-fade-up"
              onClick={(e) => e.stopPropagation()}
            >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="chip bg-cream text-terracotta">{GARMENT_LABELS[activeFormat.garment]}</p>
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

            {sharedMsg && <p className="text-xs font-semibold text-green-700 bg-green-50 p-2.5 rounded-xl">{sharedMsg}</p>}

            <button
              type="button"
              className="btn btn-primary w-full"
              onClick={() => {
                const id = activeFormat.id
                setActiveFormat(null)
                onUseFormat(id)
              }}
            >
              Utiliser ce format pour un ticket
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
          message={`Le format « ${pendingDelete.name} » sera supprimé. Les tickets déjà créés conservent leurs mesures.`}
          confirmLabel="Supprimer"
          busy={deleting}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            setDeleting(true)
            void deleteFormatAdmin(pendingDelete.id)
              .then(() => { setPendingDelete(null); return reload() })
              .catch((c) => setError(c instanceof Error ? c.message : 'Suppression impossible.'))
              .finally(() => setDeleting(false))
          }}
        />
      )}
    </section>
  )
}
