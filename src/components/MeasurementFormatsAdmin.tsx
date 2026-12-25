import { Check, Layers, Pencil, Plus, Ruler, Trash2, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { GARMENT_LABELS, MEASURE_CATALOG, type GarmentType, type MeasureDef } from '../config/measures'
import { deleteFormatAdmin, fetchFormatsAdmin, saveFormatAdmin, type MeasurementFormat } from '../lib/store'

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
    if (!name.trim()) { setError('Donnez un nom à ce format.'); return }
    if (fields.length === 0) { setError('Sélectionnez au moins une mesure.'); return }
    setBusy(true)
    setError('')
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
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={(e) => void save(e)} className="card p-5 space-y-5 animate-fade-up">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-3xl font-bold">{format ? 'Modifier le format' : 'Nouveau format réutilisable'}</h3>
          <p className="text-sm text-muted mt-1">Réutilisable lors de la création de chaque ticket.</p>
        </div>
        <button type="button" className="btn btn-outline text-sm" onClick={onCancel}>
          <X size={15} />Annuler
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm font-semibold">
          Nom du format
          <input className="input mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Robe sur mesure" required />
        </label>
        <label className="text-sm font-semibold">
          Type de création
          <select className="input mt-1" value={garment} onChange={(e) => setGarment(e.target.value as GarmentType)}>
            {(Object.keys(GARMENT_LABELS) as GarmentType[]).map((key) => (
              <option key={key} value={key}>{GARMENT_LABELS[key]}</option>
            ))}
          </select>
        </label>
      </div>

      <section>
        <h4 className="font-semibold flex items-center gap-2"><Ruler size={17} className="text-terracotta" />Mesures du catalogue</h4>
        <div className="grid sm:grid-cols-2 gap-2 mt-3">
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
        <h4 className="font-semibold">Ajouter une mesure personnalisée</h4>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            className="input"
            value={customLabel}
            onChange={(e) => setCustomLabel(e.target.value)}
            placeholder="Ex. Tour de cheville…"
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

      <section>
        <h4 className="font-semibold mb-2">Mesures sélectionnées ({fields.length})</h4>
        {fields.length === 0 ? (
          <p className="text-sm text-muted">Aucune mesure sélectionnée.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {fields.map((field) => (
              <span key={field.id} className="chip bg-cream text-ink min-h-10">
                <Check size={13} className="text-terracotta" />
                {field.label}
                <button
                  type="button"
                  aria-label={`Retirer ${field.label}`}
                  className="ml-1 w-6 h-6 grid place-items-center text-muted hover:text-terracotta cursor-pointer"
                  onClick={() => setFields((curr) => curr.filter((item) => item.id !== field.id))}
                >
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>
        )}
      </section>

      {error && <p className="text-sm text-terracotta" role="alert">{error}</p>}
      <button className="btn btn-primary w-full" type="submit" disabled={busy}>
        {busy ? 'Enregistrement…' : 'Enregistrer le format'}
      </button>
    </form>
  )
}

export default function MeasurementFormatsAdmin() {
  const [formats, setFormats] = useState<MeasurementFormat[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [error, setError] = useState('')

  const reload = async () => {
    setError('')
    try {
      setFormats(await fetchFormatsAdmin())
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chargement impossible.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void reload() }, [])

  if (loading) return <div className="card p-6 text-sm text-muted">Chargement des formats…</div>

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
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold">Formats de mesures</h2>
          <p className="text-sm text-muted mt-1">Créez vos modèles une fois et réutilisez-les à volonté.</p>
        </div>
        <button type="button" className="btn btn-primary !px-3.5 text-sm shrink-0" onClick={() => setEditing('new')}>
          <Plus size={16} />Nouveau
        </button>
      </div>

      {error && <p className="card p-3 text-sm text-terracotta" role="alert">{error}</p>}

      <div className="grid gap-3">
        {formats.map((format) => (
          <article key={format.id} className="card p-4 flex flex-col sm:flex-row sm:items-center gap-4">
            <span className="w-11 h-11 rounded-full bg-cream text-terracotta grid place-items-center shrink-0">
              <Layers size={20} />
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold">{format.name}</h3>
                <span className="chip bg-cream text-muted">{GARMENT_LABELS[format.garment] || format.garment}</span>
                {format.custom && <span className="chip bg-rose/40 text-terracotta">Personnalisé</span>}
              </div>
              <p className="text-xs text-muted mt-1">
                {format.fields.length} mesure(s) · {format.fields.map((f) => f.label).slice(0, 4).join(', ')}
                {format.fields.length > 4 ? '…' : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-outline !px-3 text-xs" onClick={() => setEditing(format.id)}>
                <Pencil size={14} />Modifier
              </button>
              {format.custom && (
                <button
                  type="button"
                  className="btn btn-outline !px-3 text-xs text-terracotta"
                  onClick={() => {
                    if (!window.confirm(`Supprimer le format « ${format.name} » ?`)) return
                    void deleteFormatAdmin(format.id).then(reload).catch((c) => setError(c instanceof Error ? c.message : 'Erreur'))
                  }}
                >
                  <Trash2 size={14} />Supprimer
                </button>
              )}
            </div>
          </article>
        ))}
      </div>

      <p className="text-xs text-muted bg-cream p-3 rounded-xl">
        Les tickets déjà créés conservent une copie figée de leurs mesures, même si vous modifiez un format ensuite.
      </p>
    </section>
  )
}
