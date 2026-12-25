import { ArrowDown, ArrowUp, ImagePlus, Play, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { formatPrice } from '../lib/format'
import { uploadOutfitImage, uploadOutfitVideo } from '../lib/images'
import { isDirectVideoUrl } from '../lib/video'
import { safeExternalUrl } from '../theme'
import {
  deleteOutfitAdmin,
  fetchAllOutfitsAdmin,
  saveOutfitAdmin,
  toggleOutfitPublishedAdmin,
  updateOutfitOrderAdmin,
  type Outfit,
} from '../lib/store'

interface VariantDraft {
  id?: string
  key: string
  name: string
  hex: string
  photo: string
  published: boolean
}

function OutfitForm({
  outfit,
  defaultOrder,
  onDone,
  onCancel,
}: {
  outfit?: Outfit
  defaultOrder: number
  onDone: () => void
  onCancel: () => void
}) {
  const [name, setName] = useState(outfit?.name ?? '')
  const [category, setCategory] = useState(outfit?.category ?? '')
  const [description, setDescription] = useState(outfit?.description ?? '')
  const [price, setPrice] = useState(outfit?.price?.toString() ?? '')
  const [currency, setCurrency] = useState(outfit?.currency ?? 'FCFA')
  const [sizes, setSizes] = useState(outfit?.sizes.join(', ') ?? 'XS, S, M, L, XL')
  const [coverPhoto, setCoverPhoto] = useState(outfit?.coverPhoto ?? '')
  const [videoUrl, setVideoUrl] = useState(outfit?.videoUrl ?? '')
  const [published, setPublished] = useState(outfit?.published ?? true)
  const [variants, setVariants] = useState<VariantDraft[]>(
    outfit?.variants.map((v) => ({
      id: v.id,
      key: v.id,
      name: v.name,
      hex: v.hex ?? '',
      photo: v.photo,
      published: v.published,
    })) ?? [],
  )
  const [removedUrls, setRemovedUrls] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const uploadCover = async (file?: File) => {
    if (!file) return
    setBusy(true); setError('')
    try {
      const url = await uploadOutfitImage(file)
      if (coverPhoto) setRemovedUrls((curr) => [...curr, coverPhoto])
      setCoverPhoto(url)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Image non téléversée.')
    } finally { setBusy(false) }
  }

  const uploadVideoFile = async (file?: File) => {
    if (!file) return
    setBusy(true); setError('')
    try {
      const url = await uploadOutfitVideo(file)
      if (videoUrl) setRemovedUrls((curr) => [...curr, videoUrl])
      setVideoUrl(url)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Vidéo non téléversée.')
    } finally { setBusy(false) }
  }

  const addVariants = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true); setError('')
    try {
      const additions: VariantDraft[] = []
      for (const file of Array.from(files)) {
        const photo = await uploadOutfitImage(file)
        additions.push({
          key: crypto.randomUUID(),
          name: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') || 'Variante',
          hex: '',
          photo,
          published: true,
        })
      }
      setVariants((curr) => [...curr, ...additions])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Upload impossible.')
    } finally { setBusy(false) }
  }

  const replaceVariant = async (key: string, file?: File) => {
    if (!file) return
    setBusy(true); setError('')
    try {
      const photo = await uploadOutfitImage(file)
      setVariants((curr) =>
        curr.map((item) => {
          if (item.key !== key) return item
          setRemovedUrls((urls) => [...urls, item.photo])
          return { ...item, photo }
        }),
      )
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Remplacement impossible.')
    } finally { setBusy(false) }
  }

  const removeVariant = (variant: VariantDraft) => {
    setRemovedUrls((curr) => [...curr, variant.photo])
    setVariants((curr) => curr.filter((item) => item.key !== variant.key))
  }

  const save = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    const numericPrice = price.trim() === '' ? null : Number(price.replace(',', '.'))
    if (!name.trim()) { setError('Donnez un nom à la tenue.'); return }
    if (numericPrice !== null && (!Number.isFinite(numericPrice) || numericPrice < 0)) {
      setError('Le prix doit être un nombre positif ou vide.')
      return
    }
    const finalCover = coverPhoto || variants[0]?.photo || ''
    if (!finalCover) {
      setError('Ajoutez au moins une image de couverture ou de variante.')
      return
    }
    const cleanVideo = videoUrl.trim()
    if (cleanVideo && !safeExternalUrl(cleanVideo)) {
      setError('Le lien vidéo doit commencer par https:// ou http://.')
      return
    }

    setBusy(true)
    try {
      await saveOutfitAdmin(
        {
          id: outfit?.id,
          name: name.trim(),
          category: category.trim() || 'Tenues',
          description: description.trim(),
          price: numericPrice,
          currency: currency.trim() || 'FCFA',
          sizes: sizes.split(',').map((s) => s.trim()).filter(Boolean),
          coverPhoto: finalCover,
          videoUrl: cleanVideo,
          order: outfit?.order ?? defaultOrder,
          published,
          variants: variants.map((v, index) => ({
            id: v.id,
            name: v.name.trim() || 'Variante',
            hex: /^#[0-9A-Fa-f]{6}$/.test(v.hex.trim()) ? v.hex.trim() : null,
            photo: v.photo,
            order: index + 1,
            published: v.published,
          })),
        },
        removedUrls,
      )
      onDone()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Enregistrement impossible.')
    } finally { setBusy(false) }
  }

  return (
    <form onSubmit={(e) => void save(e)} className="card p-5 space-y-4 animate-fade-up">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-3xl font-bold">{outfit ? 'Modifier la tenue' : 'Nouvelle tenue'}</h3>
        <button type="button" className="btn btn-outline text-sm" onClick={onCancel}><X size={15} />Annuler</button>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm font-semibold">Nom de la tenue<input className="input mt-1" value={name} onChange={(e) => setName(e.target.value)} required /></label>
        <label className="text-sm font-semibold">Catégorie<input className="input mt-1" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Hauts, Shorts, Robes…" /></label>
      </div>

      <label className="block text-sm font-semibold">Description<textarea className="input mt-1 min-h-24" value={description} onChange={(e) => setDescription(e.target.value)} /></label>

      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm font-semibold">Prix (vide = à définir)<input className="input mt-1" type="number" min="0" step="100" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
        <label className="text-sm font-semibold">Devise<input className="input mt-1" value={currency} onChange={(e) => setCurrency(e.target.value)} /></label>
      </div>

      <label className="block text-sm font-semibold">Tailles (séparées par des virgules)<input className="input mt-1" value={sizes} onChange={(e) => setSizes(e.target.value)} /></label>

      <div className="border-t border-line pt-4 space-y-3">
        <h4 className="font-semibold">Photo de couverture</h4>
        <div className="flex items-center gap-3">
          {coverPhoto ? (
            <img src={coverPhoto} alt="Aperçu couverture" className="w-20 h-20 rounded-xl object-cover" />
          ) : (
            <div className="w-20 h-20 rounded-xl bg-cream grid place-items-center text-terracotta"><ImagePlus size={24} /></div>
          )}
          <label className="btn btn-outline text-sm cursor-pointer">
            Téléverser
            <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { void uploadCover(e.target.files?.[0]); e.target.value = '' }} />
          </label>
        </div>
      </div>

      <div className="border-t border-line pt-4 space-y-3">
        <div>
          <h4 className="font-semibold flex items-center gap-2"><Play size={16} className="text-terracotta" />Vidéo de la tenue (optionnel)</h4>
          <p className="text-xs text-muted mt-0.5">Collez un lien YouTube / TikTok / Instagram ou téléversez une courte vidéo (MP4/WebM, max 20 Mo).</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            className="input text-sm"
            type="url"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=… ou TikTok/Instagram"
          />
          <label className="btn btn-outline text-sm cursor-pointer shrink-0">
            <Play size={15} />Téléverser
            <input type="file" accept="video/mp4,video/webm,video/quicktime" className="sr-only" disabled={busy} onChange={(e) => { void uploadVideoFile(e.target.files?.[0]); e.target.value = '' }} />
          </label>
        </div>
        {videoUrl && (
          <div className="flex items-center justify-between gap-3 bg-cream p-3 rounded-2xl">
            <div className="flex items-center gap-2 min-w-0">
              {isDirectVideoUrl(videoUrl) ? (
                <video src={videoUrl} className="w-16 h-12 rounded-lg object-cover bg-black shrink-0" muted playsInline />
              ) : (
                <span className="w-10 h-10 rounded-full bg-surface text-terracotta grid place-items-center shrink-0"><Play size={16} /></span>
              )}
              <span className="text-xs text-muted truncate">{videoUrl}</span>
            </div>
            <button
              type="button"
              className="text-xs font-semibold text-terracotta min-h-10 px-2 shrink-0 cursor-pointer"
              onClick={() => {
                setRemovedUrls((curr) => [...curr, videoUrl])
                setVideoUrl('')
              }}
            >
              Retirer
            </button>
          </div>
        )}
      </div>

      <div className="border-t border-line pt-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h4 className="font-semibold">Variantes de tissu / motif</h4>
            <p className="text-xs text-muted">Nom, photo, couleur hex optionnelle et visibilité.</p>
          </div>
          <label className="btn btn-outline text-sm cursor-pointer shrink-0">
            <Plus size={15} />Ajouter
            <input type="file" accept="image/*" multiple className="sr-only" disabled={busy} onChange={(e) => { void addVariants(e.target.files); e.target.value = '' }} />
          </label>
        </div>

        <div className="grid gap-3">
          {variants.map((variant, index) => (
            <div key={variant.key} className="flex gap-3 items-start bg-cream p-3 rounded-2xl">
              <img src={variant.photo} alt={variant.name} className="w-16 h-16 rounded-xl object-cover shrink-0" />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="grid sm:grid-cols-[1fr_110px] gap-2">
                  <input aria-label={`Nom variante ${index + 1}`} className="input !min-h-11 !py-1 text-sm" value={variant.name} onChange={(e) => setVariants((curr) => curr.map((item) => item.key === variant.key ? { ...item, name: e.target.value } : item))} placeholder="Nom du tissu" />
                  <input aria-label={`Couleur hex ${index + 1}`} className="input !min-h-11 !py-1 text-sm" value={variant.hex} onChange={(e) => setVariants((curr) => curr.map((item) => item.key === variant.key ? { ...item, hex: e.target.value } : item))} placeholder="#8A3B5C" />
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <label className="inline-flex items-center gap-1.5 min-h-9 cursor-pointer font-semibold">
                    <input type="checkbox" className="w-4 h-4 accent-terracotta" checked={variant.published} onChange={(e) => setVariants((curr) => curr.map((item) => item.key === variant.key ? { ...item, published: e.target.checked } : item))} />
                    Visible
                  </label>
                  <label className="font-semibold underline cursor-pointer min-h-9 inline-flex items-center">
                    Remplacer
                    <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { void replaceVariant(variant.key, e.target.files?.[0]); e.target.value = '' }} />
                  </label>
                  <button type="button" className="font-semibold text-terracotta min-h-9 cursor-pointer" onClick={() => removeVariant(variant)}>
                    Supprimer
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-3 min-h-11 text-sm font-semibold cursor-pointer">
        <input type="checkbox" className="w-5 h-5 accent-terracotta" checked={published} onChange={(e) => setPublished(e.target.checked)} />
        Publier dans la collection
      </label>

      {error && <p className="text-sm text-terracotta" role="alert">{error}</p>}
      <button className="btn btn-primary w-full" type="submit" disabled={busy}>
        {busy ? 'Traitement…' : outfit ? 'Enregistrer les modifications' : 'Créer la tenue'}
      </button>
    </form>
  )
}

export default function OutfitAdmin() {
  const [outfits, setOutfits] = useState<Outfit[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [error, setError] = useState('')

  const reload = async () => {
    setError('')
    try {
      setOutfits(await fetchAllOutfitsAdmin())
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chargement impossible.')
    } finally { setLoading(false) }
  }

  useEffect(() => { void reload() }, [])

  const swapOrder = async (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= outfits.length) return
    const a = outfits[index]
    const b = outfits[target]
    try {
      await Promise.all([
        updateOutfitOrderAdmin(a.id, b.order),
        updateOutfitOrderAdmin(b.id, a.order === b.order ? b.order + delta : a.order),
      ])
      await reload()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Réordonnancement impossible.')
    }
  }

  if (loading) return <div className="card p-6 text-sm text-muted">Chargement de la collection…</div>

  if (editing) {
    const outfit = editing === 'new' ? undefined : outfits.find((item) => item.id === editing)
    return (
      <OutfitForm
        key={editing}
        outfit={outfit}
        defaultOrder={outfits.length + 1}
        onDone={() => { setEditing(null); void reload() }}
        onCancel={() => setEditing(null)}
      />
    )
  }

  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold">Collection</h2>
          <p className="text-sm text-muted mt-1">Tenues publiées et variantes de tissu ou motif.</p>
        </div>
        <button type="button" className="btn btn-primary !px-3.5 text-sm shrink-0" onClick={() => setEditing('new')}>
          <Plus size={16} />Nouvelle
        </button>
      </div>

      {error && <p className="card p-3 text-sm text-terracotta" role="alert">{error}</p>}

      {outfits.length === 0 ? (
        <div className="card p-6 text-center text-muted">Aucune tenue pour le moment.</div>
      ) : (
        <div className="grid gap-3">
          {outfits.map((outfit, index) => (
            <article key={outfit.id} className="card p-4 space-y-3">
              <div className="flex gap-3">
                <img src={outfit.coverPhoto || outfit.variants[0]?.photo} alt="" className="w-20 h-20 rounded-xl object-cover bg-cream shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-sm">{outfit.name}</h3>
                    <span className={`chip shrink-0 ${outfit.published ? 'bg-green-100 text-green-800' : 'bg-cream text-muted'}`}>
                      {outfit.published ? 'Publiée' : 'Masquée'}
                    </span>
                  </div>
                  <p className="text-xs text-muted mt-1">{outfit.category} · {formatPrice(outfit.price, outfit.currency)}</p>
                  <p className="text-xs text-muted mt-1">Tailles : {outfit.sizes.join(', ') || 'à définir'} · {outfit.variants.length} variante(s)</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-outline !px-3 text-xs" onClick={() => setEditing(outfit.id)}>Modifier</button>
                <button
                  type="button"
                  className="btn btn-outline !px-3 text-xs"
                  onClick={() => void toggleOutfitPublishedAdmin(outfit.id, !outfit.published).then(reload)}
                >
                  {outfit.published ? 'Masquer' : 'Publier'}
                </button>
                <button type="button" className="btn btn-outline !px-2.5 text-xs" disabled={index === 0} aria-label="Monter" onClick={() => void swapOrder(index, -1)}>
                  <ArrowUp size={14} />
                </button>
                <button type="button" className="btn btn-outline !px-2.5 text-xs" disabled={index === outfits.length - 1} aria-label="Descendre" onClick={() => void swapOrder(index, 1)}>
                  <ArrowDown size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-outline !px-3 text-xs text-terracotta"
                  onClick={() => {
                    if (!window.confirm(`Supprimer « ${outfit.name} » et ses images ?`)) return
                    void deleteOutfitAdmin(outfit).then(reload).catch((c) => setError(c instanceof Error ? c.message : 'Erreur'))
                  }}
                >
                  <Trash2 size={14} />Supprimer
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
