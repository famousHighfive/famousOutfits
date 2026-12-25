import { useState, type FormEvent } from 'react'
import { ImagePlus, Plus } from 'lucide-react'
import { uploadOutfitImage } from '../lib/images'
import { formatPrice } from '../lib/format'
import { store, type Outfit, type OutfitVariant } from '../lib/store'

interface OutfitFormState {
  id?: string
  name: string
  category: string
  description: string
  price: string
  currency: string
  sizes: string
  coverPhoto: string
  variants: OutfitVariant[]
  published: boolean
  order: number
}

function formFromOutfit(outfit?: Outfit): OutfitFormState {
  return {
    id: outfit?.id,
    name: outfit?.name ?? '',
    category: outfit?.category ?? '',
    description: outfit?.description ?? '',
    price: outfit?.price?.toString() ?? '',
    currency: outfit?.currency ?? 'FCFA',
    sizes: outfit?.sizes.join(', ') ?? 'XS, S, M, L, XL',
    coverPhoto: outfit?.coverPhoto ?? '',
    variants: outfit?.variants.map((variant) => ({ ...variant })) ?? [],
    published: outfit?.published ?? true,
    order: outfit?.order ?? store.allOutfits.length + 1,
  }
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Une erreur est survenue.'
}

function OutfitForm({ outfit, onDone, onCancel }: { outfit?: Outfit; onDone: () => void; onCancel: () => void }) {
  const [form, setForm] = useState<OutfitFormState>(() => formFromOutfit(outfit))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = <K extends keyof OutfitFormState>(key: K, value: OutfitFormState[K]) => setForm((current) => ({ ...current, [key]: value }))

  const addVariants = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true); setError('')
    try {
      const additions: OutfitVariant[] = []
      for (const file of Array.from(files)) {
        const photo = await uploadOutfitImage(file)
        additions.push({
          id: crypto.randomUUID(),
          name: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') || 'Nouvelle variante',
          photo,
          order: form.variants.length + additions.length + 1,
          published: true,
        })
      }
      set('variants', [...form.variants, ...additions])
    } catch (cause) { setError(errorMessage(cause)) }
    finally { setBusy(false) }
  }

  const replaceVariant = async (id: string, file?: File) => {
    if (!file) return
    setBusy(true); setError('')
    try {
      const photo = await uploadOutfitImage(file)
      set('variants', form.variants.map((variant) => variant.id === id ? { ...variant, photo } : variant))
    } catch (cause) { setError(errorMessage(cause)) }
    finally { setBusy(false) }
  }

  const uploadCover = async (file?: File) => {
    if (!file) return
    setBusy(true); setError('')
    try { set('coverPhoto', await uploadOutfitImage(file)) }
    catch (cause) { setError(errorMessage(cause)) }
    finally { setBusy(false) }
  }

  const save = (event: FormEvent) => {
    event.preventDefault()
    setError('')
    const price = form.price.trim() === '' ? null : Number(form.price)
    if (!form.name.trim()) { setError('Donnez un nom à la tenue.'); return }
    if (price !== null && (!Number.isFinite(price) || price < 0)) { setError('Le prix doit être un nombre positif ou vide.'); return }
    if (!form.coverPhoto && !form.variants.some((variant) => variant.photo)) { setError('Ajoutez au moins une image de la tenue ou du tissu.'); return }
    const saved: Outfit = {
      id: form.id ?? crypto.randomUUID(),
      name: form.name.trim(),
      category: form.category.trim() || 'Tenues',
      description: form.description.trim(),
      price,
      currency: form.currency.trim() || 'FCFA',
      sizes: form.sizes.split(',').map((size) => size.trim()).filter(Boolean),
      coverPhoto: form.coverPhoto || form.variants.find((variant) => variant.photo)?.photo || '',
      variants: form.variants.map((variant, index) => ({ ...variant, order: index + 1 })),
      published: form.published,
      order: form.order,
    }
    try {
      store.update((db) => {
        const index = db.outfits.findIndex((item) => item.id === saved.id)
        if (index >= 0) db.outfits[index] = saved
        else db.outfits.push(saved)
      })
      onDone()
    } catch (cause) {
      setError(`Enregistrement impossible : ${errorMessage(cause)}. En démo, utilisez moins de photos ou passez au stockage Supabase.`)
    }
  }

  return (
    <form onSubmit={save} className="card p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-2xl font-bold">{outfit ? 'Modifier la tenue' : 'Nouvelle tenue'}</h3>
        <button type="button" className="btn btn-outline !min-h-10 !py-2 text-sm" onClick={onCancel}>Annuler</button>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm font-semibold">Nom de la tenue<input className="input mt-1" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Ex. Short wax" required /></label>
        <label className="text-sm font-semibold">Catégorie<input className="input mt-1" value={form.category} onChange={(e) => set('category', e.target.value)} placeholder="Short, petit sac, culotte baddie…" /></label>
      </div>
      <label className="block text-sm font-semibold">Petite description<textarea className="input mt-1 min-h-24" value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Coupe, tissu, particularités…" /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm font-semibold">Prix<input className="input mt-1" type="number" min="0" step="100" inputMode="decimal" value={form.price} onChange={(e) => set('price', e.target.value)} placeholder="Vide si à définir" /></label>
        <label className="text-sm font-semibold">Devise<input className="input mt-1" value={form.currency} onChange={(e) => set('currency', e.target.value)} placeholder="FCFA" /></label>
      </div>
      <label className="block text-sm font-semibold">Tailles disponibles<input className="input mt-1" value={form.sizes} onChange={(e) => set('sizes', e.target.value)} placeholder="XS, S, M, L, XL ou Unique" /><span className="text-xs font-normal text-muted mt-1 block">Séparez les tailles par des virgules.</span></label>

      <div className="border-t border-stone-200 pt-4 space-y-3">
        <h4 className="font-semibold">Photo de couverture</h4>
        <div className="flex items-center gap-3">
          {form.coverPhoto ? <img src={form.coverPhoto} alt="Aperçu de couverture" className="w-20 h-20 rounded-xl object-cover" /> : <div className="w-20 h-20 rounded-xl bg-cream grid place-items-center text-terracotta"><ImagePlus size={24} /></div>}
          <label className="btn btn-outline !min-h-11 !py-2 text-sm cursor-pointer">Téléverser une image<input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { void uploadCover(e.target.files?.[0]); e.target.value = '' }} /></label>
        </div>
      </div>

      <div className="border-t border-stone-200 pt-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div><h4 className="font-semibold">Variantes de tissu / motif</h4><p className="text-xs text-muted mt-1">Petites images affichées sur la fiche de la tenue.</p></div>
          <label className="btn btn-outline !min-h-11 !py-2 text-sm cursor-pointer shrink-0">{busy ? 'Envoi…' : <><Plus size={15} />images</>}<input type="file" accept="image/*" multiple className="sr-only" disabled={busy} onChange={(e) => { void addVariants(e.target.files); e.target.value = '' }} /></label>
        </div>
        {form.variants.length === 0 && <p className="text-sm text-muted bg-cream p-3 rounded-xl">Ajoutez une ou plusieurs images : chaque image deviendra une variante choisissable.</p>}
        <div className="grid gap-3">
          {form.variants.map((variant, index) => (
            <div key={variant.id} className="flex gap-3 items-start bg-cream p-3 rounded-2xl">
              <img src={variant.photo} alt={variant.name} className="w-16 h-16 rounded-xl object-cover shrink-0" />
              <div className="flex-1 min-w-0 space-y-2">
                <input aria-label={`Nom de la variante ${index + 1}`} className="input !min-h-10 !py-1 text-sm" value={variant.name} onChange={(e) => set('variants', form.variants.map((item) => item.id === variant.id ? { ...item, name: e.target.value } : item))} placeholder="Nom du tissu ou du motif" />
                <div className="flex flex-wrap gap-2">
                  <label className="text-xs font-semibold underline cursor-pointer">Remplacer l’image<input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { void replaceVariant(variant.id, e.target.files?.[0]); e.target.value = '' }} /></label>
                  <button type="button" className="text-xs font-semibold text-terracotta min-h-8" onClick={() => set('variants', form.variants.filter((item) => item.id !== variant.id))}>Supprimer</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-3 min-h-11 text-sm font-semibold"><input type="checkbox" className="w-5 h-5 accent-terracotta" checked={form.published} onChange={(e) => set('published', e.target.checked)} /> Publier cette tenue dans la collection</label>
      {error && <p className="text-sm text-terracotta" role="alert">{error}</p>}
      <button className="btn btn-primary w-full" type="submit" disabled={busy}>{busy ? 'Traitement des images…' : outfit ? 'Enregistrer les modifications' : 'Créer la tenue'}</button>
    </form>
  )
}

export default function OutfitAdmin({ refresh }: { refresh: () => void }) {
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const outfits = store.allOutfits
  if (editing) {
    const outfit = editing === 'new' ? undefined : outfits.find((item) => item.id === editing)
    return <OutfitForm key={editing} outfit={outfit} onDone={() => { setEditing(null); refresh() }} onCancel={() => setEditing(null)} />
  }
  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div><h2 className="font-display text-2xl font-bold">Collection — tenues à vendre</h2><p className="text-sm text-muted mt-1">Chaque tenue peut avoir plusieurs tissus ou motifs.</p></div>
        <button className="btn btn-primary !min-h-11 !py-2 !px-3 text-sm shrink-0" onClick={() => setEditing('new')}><Plus size={16} />Nouvelle</button>
      </div>
      {outfits.length === 0 ? <div className="card p-6 text-center text-muted">Aucune tenue. Créez la première avec ses variantes de tissu.</div> : (
        <div className="grid gap-3">
          {outfits.map((outfit) => (
            <article key={outfit.id} className="card p-3">
              <div className="flex gap-3">
                <img src={outfit.coverPhoto || outfit.variants[0]?.photo} alt="" className="w-20 h-20 rounded-xl object-cover shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2"><h3 className="font-semibold text-sm">{outfit.name}</h3><span className={`chip shrink-0 ${outfit.published ? 'bg-green-100 text-green-800' : 'bg-stone-100 text-stone-500'}`}>{outfit.published ? 'Publiée' : 'Masquée'}</span></div>
                  <p className="text-xs text-muted mt-1">{outfit.category} · {formatPrice(outfit.price, outfit.currency)}</p>
                  <p className="text-xs text-muted mt-1">Tailles : {outfit.sizes.join(', ') || 'à définir'} · {outfit.variants.length} variante(s)</p>
                </div>
              </div>
              <div className="flex gap-2 mt-3 overflow-x-auto no-scrollbar">
                {outfit.variants.map((variant) => <img key={variant.id} src={variant.photo} alt={variant.name} title={variant.name} className="w-12 h-12 rounded-lg object-cover border border-stone-200 shrink-0" />)}
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                <button className="btn btn-outline !min-h-10 !py-2 !px-3 text-xs" onClick={() => setEditing(outfit.id)}>Modifier</button>
                <button className={`chip ${outfit.published ? 'bg-green-100 text-green-800' : 'bg-stone-100 text-stone-500'}`} onClick={() => { store.update((db) => { const item = db.outfits.find((entry) => entry.id === outfit.id); if (item) item.published = !item.published }); refresh() }}>{outfit.published ? 'Masquer' : 'Publier'}</button>
                <button className="btn btn-outline !min-h-10 !py-2 !px-3 text-xs text-terracotta" onClick={() => { if (window.confirm(`Supprimer « ${outfit.name} » ?`)) { store.update((db) => { db.outfits = db.outfits.filter((item) => item.id !== outfit.id) }); refresh() } }}>Supprimer</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
