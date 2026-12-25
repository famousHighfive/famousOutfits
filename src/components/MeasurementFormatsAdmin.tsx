import { useState, type FormEvent } from 'react'
import { Check, Layers, Pencil, Plus, Ruler, Trash2, X } from 'lucide-react'
import { GARMENT_LABELS, MEASURE_CATALOG, type GarmentType, type MeasureDef } from '../config/measures'
import { store, type MeasurementFormat } from '../lib/store'

interface FormatDraft {
  id?: string
  name: string
  garment: GarmentType
  fields: MeasureDef[]
  custom: boolean
}

function FormatForm({ format, onDone, onCancel }: { format?: MeasurementFormat; onDone: () => void; onCancel: () => void }) {
  const [draft, setDraft] = useState<FormatDraft>(() => ({
    id: format?.id,
    name: format?.name ?? '',
    garment: format?.garment ?? 'haut',
    fields: format?.fields.map((field) => ({ ...field })) ?? [],
    custom: format?.custom ?? true,
  }))
  const [customLabel, setCustomLabel] = useState('')
  const [customZone, setCustomZone] = useState<'haut' | 'bas'>('bas')
  const [error, setError] = useState('')
  const selectedIds = new Set(draft.fields.map((field) => field.id))

  const toggleCatalogField = (measure: MeasureDef) => {
    setDraft((current) => ({
      ...current,
      fields: selectedIds.has(measure.id)
        ? current.fields.filter((field) => field.id !== measure.id)
        : [...current.fields, { ...measure }],
    }))
  }
  const addCustomField = () => {
    const label = customLabel.trim()
    if (!label) return
    const field: MeasureDef = { id: `custom-${crypto.randomUUID()}`, label, hint: 'Mesure en centimètres.', zone: customZone }
    setDraft((current) => ({ ...current, fields: [...current.fields, field] }))
    setCustomLabel('')
  }
  const save = (event: FormEvent) => {
    event.preventDefault()
    if (!draft.name.trim()) { setError('Donnez un nom à ce format.'); return }
    if (draft.fields.length === 0) { setError('Sélectionnez au moins une mesure.'); return }
    const saved: MeasurementFormat = {
      id: draft.id ?? crypto.randomUUID(),
      name: draft.name.trim(),
      garment: draft.garment,
      fields: draft.fields,
      custom: draft.custom,
    }
    store.update((db) => {
      const index = db.measurementFormats.findIndex((item) => item.id === saved.id)
      if (index >= 0) db.measurementFormats[index] = saved
      else db.measurementFormats.push(saved)
    })
    onDone()
  }

  return (
    <form onSubmit={save} className="card p-5 space-y-5 animate-fade-up">
      <div className="flex items-center justify-between gap-3">
        <div><h3 className="font-display text-3xl font-bold">{format ? 'Modifier le format' : 'Nouveau format réutilisable'}</h3><p className="text-sm text-muted mt-1">Vous pourrez le sélectionner lors de la création d’un ticket.</p></div>
        <button type="button" className="btn btn-outline !min-h-10 !py-2 text-sm" onClick={onCancel}><X size={15} />Annuler</button>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm font-semibold">Nom du format<input className="input mt-1" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Ex. Robe sur mesure" required /></label>
        <label className="text-sm font-semibold">Type de création
          <select className="input mt-1" value={draft.garment} onChange={(e) => setDraft({ ...draft, garment: e.target.value as GarmentType })}>
            {(Object.keys(GARMENT_LABELS) as GarmentType[]).map((garment) => <option key={garment} value={garment}>{GARMENT_LABELS[garment]}</option>)}
          </select>
        </label>
      </div>

      <section>
        <h4 className="font-semibold flex items-center gap-2"><Ruler size={17} className="text-terracotta" />Mesures du catalogue</h4>
        <p className="text-xs text-muted mt-1 mb-3">Cochez les mesures à proposer au client. Vous pouvez aussi en écrire une personnalisée.</p>
        <div className="grid sm:grid-cols-2 gap-2">
          {MEASURE_CATALOG.map((measure) => {
            const checked = selectedIds.has(measure.id)
            return <label key={measure.id} className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition ${checked ? 'border-terracotta bg-cream' : 'border-[#E9DDE2] bg-white'}`}><input type="checkbox" className="mt-0.5 w-4 h-4 accent-terracotta" checked={checked} onChange={() => toggleCatalogField(measure)} /><span><span className="text-sm font-semibold block">{measure.label}</span><span className="text-xs text-muted block mt-0.5">{measure.hint}</span></span></label>
          })}
        </div>
      </section>

      <section className="bg-cream rounded-2xl p-4">
        <h4 className="font-semibold">Ajouter une mesure personnalisée</h4>
        <div className="flex flex-col sm:flex-row gap-2 mt-3">
          <input className="input" value={customLabel} onChange={(e) => setCustomLabel(e.target.value)} placeholder="Ex. Hanche, longueur du bras…" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomField() } }} />
          <select className="input sm:w-32" aria-label="Zone de la mesure personnalisée" value={customZone} onChange={(e) => setCustomZone(e.target.value as 'haut' | 'bas')}><option value="haut">Haut</option><option value="bas">Bas</option></select>
          <button type="button" className="btn btn-outline shrink-0" onClick={addCustomField}><Plus size={16} />Ajouter</button>
        </div>
      </section>

      <section>
        <h4 className="font-semibold mb-2">Mesures sélectionnées ({draft.fields.length})</h4>
        {draft.fields.length === 0 ? <p className="text-sm text-muted">Aucune mesure sélectionnée pour le moment.</p> : <div className="flex flex-wrap gap-2">{draft.fields.map((field) => <span key={field.id} className="chip bg-cream text-ink"><Check size={13} className="text-terracotta" />{field.label}<button type="button" aria-label={`Retirer ${field.label}`} className="ml-1 text-muted hover:text-terracotta" onClick={() => setDraft({ ...draft, fields: draft.fields.filter((item) => item.id !== field.id) })}><X size={13} /></button></span>)}</div>}
      </section>
      {error && <p className="text-sm text-terracotta" role="alert">{error}</p>}
      <button className="btn btn-primary w-full" type="submit">Enregistrer le format</button>
    </form>
  )
}

export default function MeasurementFormatsAdmin({ refresh }: { refresh: () => void }) {
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const formats = store.measurementFormats
  if (editing) {
    const format = editing === 'new' ? undefined : formats.find((item) => item.id === editing)
    return <FormatForm key={editing} format={format} onDone={() => { setEditing(null); refresh() }} onCancel={() => setEditing(null)} />
  }
  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div><h2 className="font-display text-3xl font-bold">Formats de mesures</h2><p className="text-sm text-muted mt-1">Créez vos modèles de mesures une fois, puis réutilisez-les pour chaque client.</p></div>
        <button className="btn btn-primary !min-h-11 !py-2 !px-3 text-sm shrink-0" onClick={() => setEditing('new')}><Plus size={16} />Nouveau</button>
      </div>
      <div className="grid gap-3">
        {formats.map((format) => (
          <article key={format.id} className="card p-4 flex flex-col sm:flex-row sm:items-center gap-4">
            <span className="w-11 h-11 rounded-full bg-cream text-terracotta grid place-items-center shrink-0"><Layers size={20} /></span>
            <div className="flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{format.name}</h3><span className="chip bg-cream text-muted">{GARMENT_LABELS[format.garment] || format.garment}</span>{format.custom && <span className="chip bg-rose/40 text-terracotta">Personnalisé</span>}</div><p className="text-xs text-muted mt-1">{format.fields.length} mesure(s) · {format.fields.map((field) => field.label).slice(0, 4).join(', ')}{format.fields.length > 4 ? '…' : ''}</p></div>
            <div className="flex gap-2"><button className="btn btn-outline !min-h-10 !py-2 !px-3 text-xs" onClick={() => setEditing(format.id)}><Pencil size={14} />Modifier</button>{format.custom && <button className="btn btn-outline !min-h-10 !py-2 !px-3 text-xs text-terracotta" onClick={() => { if (window.confirm(`Supprimer le format « ${format.name} » ?`)) { store.update((db) => { db.measurementFormats = db.measurementFormats.filter((item) => item.id !== format.id) }); refresh() } }}><Trash2 size={14} />Supprimer</button>}</div>
          </article>
        ))}
      </div>
      <p className="text-xs text-muted bg-cream p-3 rounded-xl">Les formats par défaut restent disponibles. Les tickets déjà créés conservent leurs propres mesures, même si vous modifiez un format.</p>
    </section>
  )
}
