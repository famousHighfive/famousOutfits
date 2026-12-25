import { useState, type FormEvent } from 'react'
import { CalendarCheck, ImagePlus, Pencil, Plus, Trash2, X } from 'lucide-react'
import { uploadOutfitImage } from '../lib/images'
import { store, type Creation } from '../lib/store'

interface CreationDraft {
  id?: string
  title: string
  fabric: string
  description: string
  photo: string
  clientName: string
  agreementDate: string
  published: boolean
  date: string
}

function CreationForm({ creation, onDone, onCancel }: { creation?: Creation; onDone: () => void; onCancel: () => void }) {
  const [draft, setDraft] = useState<CreationDraft>(() => ({
    id: creation?.id,
    title: creation?.title ?? '',
    fabric: creation?.fabric ?? '',
    description: creation?.description ?? '',
    photo: creation?.photo ?? '',
    clientName: creation?.clientName ?? '',
    agreementDate: creation?.agreementDate ?? '',
    published: creation?.published ?? false,
    date: creation?.date ?? new Date().toISOString().slice(0, 10),
  }))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = <K extends keyof CreationDraft>(key: K, value: CreationDraft[K]) => setDraft((current) => ({ ...current, [key]: value }))

  const uploadPhoto = async (file?: File) => {
    if (!file) return
    setBusy(true); setError('')
    try { set('photo', await uploadOutfitImage(file)) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Image non téléversée.') }
    finally { setBusy(false) }
  }
  const save = (event: FormEvent) => {
    event.preventDefault()
    if (!draft.title.trim() || !draft.fabric.trim()) { setError('Le titre et le tissu sont nécessaires.'); return }
    if (draft.published && !draft.agreementDate) { setError('Ajoutez la date d’accord du client avant de publier.'); return }
    if (draft.published && !draft.photo) { setError('Ajoutez une photo avant de publier.'); return }
    const saved: Creation = {
      id: draft.id ?? crypto.randomUUID(), title: draft.title.trim(), fabric: draft.fabric.trim(), description: draft.description.trim(),
      photo: draft.photo, clientName: draft.clientName.trim() || null, agreementDate: draft.agreementDate || null,
      date: draft.date, published: draft.published,
    }
    try {
      store.update((db) => {
        const index = db.creations.findIndex((item) => item.id === saved.id)
        if (index >= 0) db.creations[index] = saved
        else db.creations.push(saved)
      })
      onDone()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Enregistrement impossible.') }
  }

  return (
    <form onSubmit={save} className="card p-5 space-y-4 animate-fade-up">
      <div className="flex items-center justify-between gap-3"><div><h3 className="font-display text-3xl font-bold">{creation ? 'Modifier la réalisation' : 'Nouvelle réalisation client'}</h3><p className="text-sm text-muted mt-1">Une tenue cousue pour un client, avec son accord avant publication.</p></div><button type="button" className="btn btn-outline !min-h-10 !py-2 text-sm" onClick={onCancel}><X size={15} />Annuler</button></div>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm font-semibold">Titre du modèle<input className="input mt-1" value={draft.title} onChange={(e) => set('title', e.target.value)} placeholder="Ex. Robe wax" required /></label>
        <label className="text-sm font-semibold">Tissu<input className="input mt-1" value={draft.fabric} onChange={(e) => set('fabric', e.target.value)} placeholder="Ex. Wax orange" required /></label>
      </div>
      <label className="block text-sm font-semibold">Description<textarea className="input mt-1 min-h-24" value={draft.description} onChange={(e) => set('description', e.target.value)} placeholder="Coupe, finitions, particularités…" /></label>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm font-semibold">Prénom affiché (si accord)<input className="input mt-1" value={draft.clientName} onChange={(e) => set('clientName', e.target.value)} placeholder="Prénom du client" /></label>
        <label className="text-sm font-semibold">Date d’accord du client<input className="input mt-1" type="date" value={draft.agreementDate} onChange={(e) => set('agreementDate', e.target.value)} /></label>
      </div>
      <div className="bg-cream rounded-2xl p-4">
        <h4 className="font-semibold flex items-center gap-2"><ImagePlus size={17} className="text-terracotta" />Photo de la réalisation</h4>
        <div className="flex items-center gap-3 mt-3">{draft.photo ? <img src={draft.photo} alt="Aperçu" className="w-20 h-20 rounded-xl object-cover" /> : <span className="w-20 h-20 rounded-xl bg-white grid place-items-center text-muted"><ImagePlus size={24} /></span>}<label className="btn btn-outline !min-h-11 !py-2 text-sm cursor-pointer">{busy ? 'Traitement…' : 'Téléverser une photo'}<input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { void uploadPhoto(e.target.files?.[0]); e.target.value = '' }} /></label></div>
      </div>
      <label className="flex items-center gap-3 min-h-11 text-sm font-semibold"><input type="checkbox" className="w-5 h-5 accent-terracotta" checked={draft.published} onChange={(e) => set('published', e.target.checked)} />Publier dans les réalisations</label>
      {draft.published && !draft.agreementDate && <p className="text-xs text-terracotta flex items-center gap-2"><CalendarCheck size={15} />La date d’accord est obligatoire pour la publication.</p>}
      {error && <p className="text-sm text-terracotta" role="alert">{error}</p>}
      <button className="btn btn-primary w-full" type="submit" disabled={busy}>Enregistrer la réalisation</button>
    </form>
  )
}

export default function CreationsAdmin({ refresh }: { refresh: () => void }) {
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [error, setError] = useState('')
  const creations = store.allCreations
  if (editing) {
    const creation = editing === 'new' ? undefined : creations.find((item) => item.id === editing)
    return <CreationForm key={editing} creation={creation} onDone={() => { setEditing(null); refresh() }} onCancel={() => setEditing(null)} />
  }
  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-3"><div><h2 className="font-display text-3xl font-bold">Réalisations clients</h2><p className="text-sm text-muted mt-1">Ajoutez une tenue cousue pour un client. Sa photo reste masquée sans accord.</p></div><button className="btn btn-primary !min-h-11 !py-2 !px-3 text-sm shrink-0" onClick={() => setEditing('new')}><Plus size={16} />Nouvelle</button></div>
      {error && <p className="text-sm text-terracotta bg-cream p-3 rounded-xl" role="alert">{error}</p>}
      <div className="grid gap-3">
        {creations.map((creation) => (
          <article key={creation.id} className="card p-4">
            <div className="flex gap-3"><img src={creation.photo} alt="" className="w-20 h-20 rounded-xl object-cover shrink-0" /><div className="flex-1 min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{creation.title}</h3><span className={`chip ${creation.published && creation.agreementDate ? 'bg-green-100 text-green-800' : 'bg-stone-100 text-stone-500'}`}>{creation.published && creation.agreementDate ? 'Publiée' : 'Masquée'}</span></div><p className="text-xs text-muted mt-1">{creation.fabric} · {creation.clientName || 'Prénom non affiché'}</p><p className="text-xs text-muted mt-1">{creation.agreementDate ? `Accord : ${new Date(creation.agreementDate).toLocaleDateString('fr-FR')}` : 'Accord client manquant'}</p></div></div>
            <div className="flex flex-wrap gap-2 mt-3"><button className="btn btn-outline !min-h-10 !py-2 !px-3 text-xs" onClick={() => setEditing(creation.id)}><Pencil size={14} />Modifier</button><button className="btn btn-outline !min-h-10 !py-2 !px-3 text-xs" onClick={() => { if (!creation.published && !creation.agreementDate) { setError('Cette réalisation ne peut pas être publiée sans date d’accord.'); return } store.update((db) => { const item = db.creations.find((entry) => entry.id === creation.id); if (item) item.published = !item.published }); setError(''); refresh() }}>{creation.published ? 'Masquer' : 'Publier'}</button><button className="btn btn-outline !min-h-10 !py-2 !px-3 text-xs text-terracotta" onClick={() => { if (window.confirm(`Supprimer « ${creation.title} » ?`)) { store.update((db) => { db.creations = db.creations.filter((item) => item.id !== creation.id) }); refresh() } }}><Trash2 size={14} />Supprimer</button></div>
          </article>
        ))}
      </div>
    </section>
  )
}
