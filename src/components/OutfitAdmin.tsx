import { ArrowDown, ArrowUp, ImagePlus, Link2, Play, Plus, Tag, Trash2, Upload, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { formatPrice } from '../lib/format'
import { uploadOutfitImage, uploadOutfitVideo } from '../lib/images'
import {
  addCategoryAdmin,
  deleteCategoryAdmin,
  deleteOutfitAdmin,
  fetchAllOutfitsAdmin,
  fetchCategories,
  generateLocalRef,
  saveOutfitAdmin,
  toggleOutfitPublishedAdmin,
  updateOutfitOrderAdmin,
  type Category,
  type Outfit,
} from '../lib/store'
import { isDirectVideoUrl } from '../lib/video'
import { safeExternalUrl } from '../theme'
import AdminHelpGuide from './AdminHelpGuide'
import BulkActionBar from './BulkActionBar'
import ConfirmModal from './ConfirmModal'
import { useToast } from './ToastProvider'
import UploadLoader from './UploadLoader'

const COLLECTION_HELP = [
  { title: 'Ajouter une tenue', text: 'Cliquez sur Nouvelle tenue pour téléverser jusqu’à 5 photos libellées et une vidéo optionnelle.', target: '[data-tour="outfit-add"]' },
  { title: 'Gérer les catégories', text: 'Choisissez une catégorie existante ou créez-en une nouvelle directement ici.', target: '[data-tour="outfit-cats"]' },
  { title: 'Publier et ordonner', text: 'Utilisez les flèches Monter/Descendre pour placer vos tenues favorites en premier.', target: '[data-tour="outfit-list"]' },
]

const MAX_PHOTOS = 5

interface VariantDraft {
  id?: string
  key: string
  name: string
  hex: string
  photo: string
  published: boolean
}

function CategoriesManager({
  categories,
  onChange,
}: {
  categories: Category[]
  onChange: () => Promise<void>
}) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [pendingCat, setPendingCat] = useState<Category | null>(null)
  const [error, setError] = useState('')

  const add = async () => {
    const clean = name.trim()
    if (!clean) return
    setBusy(true); setError('')
    try {
      await addCategoryAdmin(clean, categories.length + 1)
      setName('')
      await onChange()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Ajout impossible.')
    } finally { setBusy(false) }
  }

  const confirmRemove = async () => {
    if (!pendingCat) return
    setBusy(true); setError('')
    try {
      await deleteCategoryAdmin(pendingCat.id)
      setPendingCat(null)
      await onChange()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Suppression impossible.')
    } finally { setBusy(false) }
  }

  return (
    <div className="card p-4 sm:p-5 bg-cream border-0 space-y-3">
      <div className="flex items-center gap-2">
        <Tag size={17} className="text-terracotta" />
        <h3 className="font-semibold text-sm">Gérer les catégories</h3>
      </div>
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <span key={cat.id} className="chip bg-surface border border-line text-ink min-h-9">
            {cat.name}
            <button
              type="button"
              aria-label={`Supprimer ${cat.name}`}
              disabled={busy}
              onClick={() => setPendingCat(cat)}
              className="ml-1 w-5 h-5 grid place-items-center text-muted hover:text-terracotta cursor-pointer"
            >
              <X size={12} />
            </button>
          </span>
        ))}
        {categories.length === 0 && <p className="text-xs text-muted">Aucune catégorie enregistrée.</p>}
      </div>
      <div className="flex gap-2">
        <input
          className="input !min-h-11 text-sm"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex. Combinaisons, Robes de soirée…"
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void add() } }}
        />
        <button type="button" className="btn btn-outline !min-h-11 text-xs shrink-0" disabled={busy} onClick={() => void add()}>
          <Plus size={15} />Ajouter
        </button>
      </div>
      {error && <p className="text-xs text-terracotta" role="alert">{error}</p>}
      {pendingCat && (
        <ConfirmModal
          title="Supprimer cette catégorie ?"
          message={`La catégorie « ${pendingCat.name} » sera retirée de la liste.`}
          confirmLabel="Supprimer"
          busy={busy}
          onCancel={() => setPendingCat(null)}
          onConfirm={() => void confirmRemove()}
        />
      )}
    </div>
  )
}

function OutfitForm({
  outfit,
  categories,
  defaultOrder,
  onCategoriesRefresh,
  onDone,
  onCancel,
}: {
  outfit?: Outfit
  categories: Category[]
  defaultOrder: number
  onCategoriesRefresh: () => Promise<void>
  onDone: () => void
  onCancel: () => void
}) {
  const [reference] = useState(outfit?.reference ?? generateLocalRef())
  const [name, setName] = useState(outfit?.name ?? '')
  const [category, setCategory] = useState(outfit?.category ?? categories[0]?.name ?? '')
  const [newCategory, setNewCategory] = useState('')
  const [description, setDescription] = useState(outfit?.description ?? '')
  const [price, setPrice] = useState(outfit?.price?.toString() ?? '')
  const [currency, setCurrency] = useState(outfit?.currency ?? 'FCFA')
  const [sizes, setSizes] = useState(outfit?.sizes.join(', ') ?? 'S, M, L, XL')
  const [videoUrl, setVideoUrl] = useState(outfit?.videoUrl ?? '')
  const [published, setPublished] = useState(outfit?.published ?? true)
  const [variants, setVariants] = useState<VariantDraft[]>(
    outfit?.variants.map((v) => ({
      id: v.id, key: v.id, name: v.name, hex: v.hex ?? '', photo: v.photo, published: v.published,
    })) ?? [],
  )
  const [photoLink, setPhotoLink] = useState('')
  const [photoLinkLabel, setPhotoLinkLabel] = useState('')
  const [removedUrls, setRemovedUrls] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [uploadingMedia, setUploadingMedia] = useState(false)
  const [error, setError] = useState('')

  const remaining = MAX_PHOTOS - variants.length

  const addVariantFiles = async (files: FileList | null) => {
    if (!files?.length) return
    if (remaining <= 0) { setError(`Maximum ${MAX_PHOTOS} images par tenue.`); return }
    const slice = Array.from(files).slice(0, remaining)
    setUploadingMedia(true); setError('')
    try {
      const additions: VariantDraft[] = []
      for (const file of slice) {
        const photo = await uploadOutfitImage(file)
        additions.push({
          key: crypto.randomUUID(),
          name: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') || 'Tissu',
          hex: '',
          photo,
          published: true,
        })
      }
      setVariants((curr) => [...curr, ...additions])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Upload impossible.')
    } finally { setUploadingMedia(false) }
  }

  const addVariantByLink = () => {
    setError('')
    if (remaining <= 0) { setError(`Maximum ${MAX_PHOTOS} images par tenue.`); return }
    const safe = safeExternalUrl(photoLink)
    if (!safe) { setError('Collez un lien image valide (https://...).'); return }
    setVariants((curr) => [
      ...curr,
      {
        key: crypto.randomUUID(),
        name: photoLinkLabel.trim() || `Modèle ${curr.length + 1}`,
        hex: '',
        photo: safe,
        published: true,
      },
    ])
    setPhotoLink('')
    setPhotoLinkLabel('')
  }

  const replaceVariant = async (key: string, file?: File) => {
    if (!file) return
    setUploadingMedia(true); setError('')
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
    } finally { setUploadingMedia(false) }
  }

  const uploadVideoFile = async (file?: File) => {
    if (!file) return
    setUploadingMedia(true); setError('')
    try {
      const url = await uploadOutfitVideo(file)
      if (videoUrl) setRemovedUrls((curr) => [...curr, videoUrl])
      setVideoUrl(url)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Vidéo non téléversée.')
    } finally { setUploadingMedia(false) }
  }

  const save = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (!name.trim()) { setError('Donnez un nom à la tenue.'); return }
    const numericPrice = price.trim() === '' ? null : Number(price.replace(',', '.'))
    if (numericPrice !== null && (!Number.isFinite(numericPrice) || numericPrice < 0)) {
      setError('Le prix doit être un nombre positif ou vide.')
      return
    }
    if (variants.length === 0) {
      setError('Ajoutez au moins une photo (avec son libellé) via upload ou lien.')
      return
    }
    const cleanVideo = videoUrl.trim()
    if (cleanVideo && !safeExternalUrl(cleanVideo)) {
      setError('Le lien vidéo doit commencer par https:// ou http://.')
      return
    }

    let finalCategory = newCategory.trim() || category.trim() || 'Tenues'
    setBusy(true)
    try {
      if (newCategory.trim() && !categories.some((c) => c.name.toLowerCase() === newCategory.trim().toLowerCase())) {
        await addCategoryAdmin(newCategory.trim(), categories.length + 1)
        await onCategoriesRefresh()
      }
      await saveOutfitAdmin(
        {
          id: outfit?.id,
          reference,
          name: name.trim(),
          category: finalCategory,
          description: description.trim(),
          price: numericPrice,
          currency: currency.trim() || 'FCFA',
          sizes: sizes.split(',').map((s) => s.trim()).filter(Boolean),
          coverPhoto: variants[0].photo,
          videoUrl: cleanVideo,
          order: outfit?.order ?? defaultOrder,
          published,
          variants: variants.map((v, index) => ({
            id: v.id,
            name: v.name.trim() || `Variante ${index + 1}`,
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
    <form onSubmit={(e) => void save(e)} className="card p-5 sm:p-6 space-y-5 animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="chip bg-cream text-terracotta text-[11px]">Référence auto : {reference}</span>
          <h3 className="font-display text-3xl font-bold mt-2">{outfit ? 'Modifier la tenue' : 'Nouvelle tenue'}</h3>
        </div>
        <button type="button" className="btn btn-outline text-sm shrink-0" onClick={onCancel}><X size={15} />Annuler</button>
      </div>

      {/* 1. MÉDIAS EN PREMIER (photos + vidéo optionnelle) */}
      {uploadingMedia ? (
        <UploadLoader label="Téléversement des médias en cours…" />
      ) : (
        <div className="bg-cream rounded-2xl p-4 space-y-4 border border-terracotta/20">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-semibold">Photos de la tenue & tissus ({variants.length}/{MAX_PHOTOS})</h4>
                <p className="text-xs text-muted">Chaque image a son libellé et s’affiche en miniature. La 1ère sert d’aperçu.</p>
              </div>
              <label className={`btn btn-primary !px-3.5 text-xs shrink-0 ${remaining <= 0 || busy ? 'opacity-50 pointer-events-none' : 'cursor-pointer'}`}>
                <Upload size={14} />Téléverser ({remaining} max)
                <input type="file" accept="image/*" multiple className="sr-only" disabled={remaining <= 0 || busy} onChange={(e) => { void addVariantFiles(e.target.files); e.target.value = '' }} />
              </label>
            </div>

            <div className="grid sm:grid-cols-[1fr_160px_auto] gap-2">
              <input className="input !min-h-11 text-sm" type="url" value={photoLink} onChange={(e) => setPhotoLink(e.target.value)} placeholder="Ou coller le lien d’une image (https://...)" />
              <input className="input !min-h-11 text-sm" value={photoLinkLabel} onChange={(e) => setPhotoLinkLabel(e.target.value)} placeholder="Libellé (ex. Wax bleu)" />
              <button type="button" className="btn btn-outline !min-h-11 text-xs shrink-0" disabled={remaining <= 0} onClick={addVariantByLink}>
                <Link2 size={14} />Ajouter
              </button>
            </div>

            <div className="grid gap-2.5">
              {variants.map((variant, index) => (
                <div key={variant.key} className="flex gap-3 items-start bg-surface border border-line p-3 rounded-2xl">
                  <img src={variant.photo} alt={variant.name} className="w-16 h-16 rounded-xl object-cover shrink-0 bg-cream" />
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="grid sm:grid-cols-[1fr_115px] gap-2">
                      <input aria-label={`Libellé photo ${index + 1}`} className="input !min-h-11 !py-1 text-sm" value={variant.name} onChange={(e) => setVariants((curr) => curr.map((item) => item.key === variant.key ? { ...item, name: e.target.value } : item))} placeholder="Ex. Terracotta uni, Wax vert…" />
                      <input aria-label={`Couleur hex ${index + 1}`} className="input !min-h-11 !py-1 text-sm" value={variant.hex} onChange={(e) => setVariants((curr) => curr.map((item) => item.key === variant.key ? { ...item, hex: e.target.value } : item))} placeholder="#8A3B5C" />
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <label className="inline-flex items-center gap-1.5 min-h-8 cursor-pointer font-semibold">
                        <input type="checkbox" className="w-4 h-4 accent-terracotta" checked={variant.published} onChange={(e) => setVariants((curr) => curr.map((item) => item.key === variant.key ? { ...item, published: e.target.checked } : item))} />
                        Visible
                      </label>
                      <label className="font-semibold underline cursor-pointer">
                        Remplacer<input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { void replaceVariant(variant.key, e.target.files?.[0]); e.target.value = '' }} />
                      </label>
                      <button type="button" className="font-semibold text-terracotta cursor-pointer" onClick={() => { setRemovedUrls((u) => [...u, variant.photo]); setVariants((curr) => curr.filter((i) => i.key !== variant.key)) }}>
                        Supprimer
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {variants.length === 0 && (
                <div className="p-4 rounded-2xl border border-dashed border-line bg-surface/60 text-center text-xs text-muted flex flex-col items-center gap-1.5">
                  <ImagePlus size={20} className="text-terracotta" />
                  Ajoutez jusqu’à {MAX_PHOTOS} photos de votre tenue (upload ou lien).
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-line/80 pt-3 space-y-2.5">
            <div>
              <h4 className="font-semibold text-sm flex items-center gap-2"><Play size={16} className="text-terracotta" />Vidéo de la tenue (optionnel)</h4>
              <p className="text-xs text-muted mt-0.5">Apparaît juste après les photos dans la galerie (lien ou MP4/WebM/MOV max 20 Mo).</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input className="input !min-h-11 text-sm" type="url" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="Coller un lien YouTube, TikTok, Instagram…" />
              <label className="btn btn-outline !min-h-11 text-xs cursor-pointer shrink-0">
                <Upload size={14} />Téléverser
                <input type="file" accept="video/mp4,video/webm,video/quicktime" className="sr-only" disabled={busy} onChange={(e) => { void uploadVideoFile(e.target.files?.[0]); e.target.value = '' }} />
              </label>
            </div>
            {videoUrl && (
              <div className="flex items-center justify-between gap-3 bg-surface border border-line p-2.5 rounded-xl">
                <div className="flex items-center gap-2 min-w-0">
                  {isDirectVideoUrl(videoUrl) ? (
                    <video src={videoUrl} className="w-16 h-12 rounded-lg object-cover bg-black shrink-0" muted playsInline />
                  ) : (
                    <span className="w-10 h-10 rounded-full bg-cream text-terracotta grid place-items-center shrink-0"><Play size={16} /></span>
                  )}
                  <span className="text-xs text-muted truncate">{videoUrl}</span>
                </div>
                <button type="button" className="text-xs font-semibold text-terracotta cursor-pointer shrink-0" onClick={() => { setRemovedUrls((u) => [...u, videoUrl]); setVideoUrl('') }}>
                  Retirer
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. DÉTAILS ENSUITE */}
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm font-semibold">
          Nom de la tenue
          <input className="input mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Mini robe croisée wax" required />
        </label>
        <label className="text-sm font-semibold">
          Catégorie existante
          <select className="input mt-1" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Choisir une catégorie…</option>
            {categories.map((cat) => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
            {category && !categories.some((c) => c.name === category) && <option value={category}>{category}</option>}
          </select>
        </label>
      </div>

      <label className="block text-sm font-semibold">
        Ou créer une nouvelle catégorie directement (optionnel)
        <input className="input mt-1" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Ex. Bomba, Agavo, Tenue de fête…" />
      </label>

      <label className="block text-sm font-semibold">
        Description
        <textarea className="input mt-1 min-h-24" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Décrivez la coupe, le confort, les tissus conseillés…" />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm font-semibold">
          Prix (vide si à confirmer)
          <input className="input mt-1" type="number" min="0" step="100" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Ex. 15000" />
        </label>
        <label className="text-sm font-semibold">
          Devise
          <input className="input mt-1" value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="FCFA" />
        </label>
      </div>

      <label className="block text-sm font-semibold">
        Tailles disponibles (séparées par des virgules)
        <input className="input mt-1" value={sizes} onChange={(e) => setSizes(e.target.value)} placeholder="Ex. S, M, L, XL ou Unique" />
      </label>

      <label className="flex items-center gap-3 min-h-11 text-sm font-semibold cursor-pointer">
        <input type="checkbox" className="w-5 h-5 accent-terracotta" checked={published} onChange={(e) => setPublished(e.target.checked)} />
        Publier cette tenue dans ma collection
      </label>

      {error && <p className="text-sm text-terracotta" role="alert">{error}</p>}
      <button className="btn btn-primary w-full" type="submit" disabled={busy || uploadingMedia}>
        {uploadingMedia ? 'Envoi média en cours…' : busy ? 'Enregistrement…' : outfit ? 'Enregistrer les modifications' : 'Ajouter à ma collection'}
      </button>
    </form>
  )
}

export default function OutfitAdmin() {
  const toast = useToast()
  const [outfits, setOutfits] = useState<Outfit[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [showCats, setShowCats] = useState(false)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Outfit | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkBusy, setBulkBusy] = useState(false)
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false)
  const [error, setError] = useState('')

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAllOutfits = () => {
    setSelectedIds((prev) =>
      prev.size === outfits.length ? new Set() : new Set(outfits.map((o) => o.id)),
    )
  }

  const runBulkPublish = async (published: boolean) => {
    const targets = outfits.filter((o) => selectedIds.has(o.id))
    if (targets.length === 0) return
    setBulkBusy(true)
    try {
      await Promise.all(targets.map((o) => toggleOutfitPublishedAdmin(o.id, published)))
      toast.success(`${targets.length} tenue(s) ${published ? 'publiée(s)' : 'masquée(s)'}.`)
      setSelectedIds(new Set())
      await reload()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Action impossible.')
    } finally { setBulkBusy(false) }
  }

  const runBulkDelete = async () => {
    const targets = outfits.filter((o) => selectedIds.has(o.id))
    setBulkBusy(true)
    try {
      await Promise.all(targets.map((o) => deleteOutfitAdmin(o)))
      toast.success(`${targets.length} tenue(s) supprimée(s).`)
      setSelectedIds(new Set())
      setConfirmBulkDelete(false)
      await reload()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Suppression impossible.')
    } finally { setBulkBusy(false) }
  }

  const reload = async () => {
    setError('')
    try {
      const [o, c] = await Promise.all([fetchAllOutfitsAdmin(), fetchCategories(true)])
      setOutfits(o)
      setCategories(c)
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
    await Promise.all([
      updateOutfitOrderAdmin(a.id, b.order),
      updateOutfitOrderAdmin(b.id, a.order === b.order ? b.order + delta : a.order),
    ])
    await reload()
  }

  if (loading) return <div className="card p-6 text-sm text-muted">Chargement de la collection…</div>

  if (editing) {
    const outfit = editing === 'new' ? undefined : outfits.find((item) => item.id === editing)
    return (
      <OutfitForm
        key={editing}
        outfit={outfit}
        categories={categories}
        defaultOrder={outfits.length + 1}
        onCategoriesRefresh={async () => setCategories(await fetchCategories(true))}
        onDone={() => { setEditing(null); void reload() }}
        onCancel={() => setEditing(null)}
      />
    )
  }

  return (
    <section className="space-y-4">
      <AdminHelpGuide
        storageKey="collection"
        heading="Comment gérer votre collection ?"
        steps={COLLECTION_HELP}
      />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold">Ma collection</h2>
          <p className="text-sm text-muted mt-1">Ajoutez vos tenues avec jusqu’à 5 photos libellées et une vidéo optionnelle.</p>
        </div>
        <div className="flex gap-2">
          <button data-tour="outfit-cats" type="button" className="btn btn-outline !px-3 text-xs" onClick={() => setShowCats((s) => !s)}>
            <Tag size={14} />Catégories
          </button>
          <button data-tour="outfit-add" type="button" className="btn btn-primary !px-3.5 text-sm" onClick={() => setEditing('new')}>
            <Plus size={16} />Nouvelle tenue
          </button>
        </div>
      </div>

      {showCats && <CategoriesManager categories={categories} onChange={async () => setCategories(await fetchCategories(true))} />}

      {error && <p className="card p-3 text-sm text-terracotta" role="alert">{error}</p>}

      {outfits.length === 0 ? (
        <div className="card p-6 text-center text-muted text-sm">Aucune tenue ajoutée pour le moment.</div>
      ) : (
        <div className="space-y-3">
          <BulkActionBar
            totalCount={outfits.length}
            selectedCount={selectedIds.size}
            onToggleAll={toggleAllOutfits}
            onClear={() => setSelectedIds(new Set())}
          >
            <button type="button" disabled={bulkBusy} className="btn btn-outline !min-h-8 !px-3 text-xs" onClick={() => void runBulkPublish(true)}>Publier</button>
            <button type="button" disabled={bulkBusy} className="btn btn-outline !min-h-8 !px-3 text-xs" onClick={() => void runBulkPublish(false)}>Masquer</button>
            <button type="button" disabled={bulkBusy} className="btn btn-outline !min-h-8 !px-3 text-xs text-terracotta" onClick={() => setConfirmBulkDelete(true)}>
              <Trash2 size={13} />Supprimer
            </button>
          </BulkActionBar>
          <div data-tour="outfit-list" className="grid gap-3">
          {outfits.map((outfit, index) => {
            const isSelected = selectedIds.has(outfit.id)
            return (
            <article key={outfit.id} className={`card p-4 space-y-3 transition ${isSelected ? 'border-terracotta ring-1 ring-terracotta/30' : ''}`}>
              <div className="flex gap-3">
                <label className="pt-1 shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-terracotta"
                    checked={isSelected}
                    onChange={() => toggleSelect(outfit.id)}
                    aria-label={`Sélectionner ${outfit.name}`}
                  />
                </label>
                <img src={outfit.coverPhoto || outfit.variants[0]?.photo} alt="" className="w-20 h-20 rounded-xl object-cover bg-cream shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-terracotta">Réf. {outfit.reference}</span>
                      <h3 className="font-semibold text-sm">{outfit.name}</h3>
                    </div>
                    <span className={`chip shrink-0 ${outfit.published ? 'bg-green-100 text-green-800' : 'bg-cream text-muted'}`}>
                      {outfit.published ? 'Publiée' : 'Masquée'}
                    </span>
                  </div>
                  <p className="text-xs text-muted mt-1">{outfit.category} · {formatPrice(outfit.price, outfit.currency)}</p>
                  <p className="text-xs text-muted mt-0.5">{outfit.variants.length} photo(s){outfit.videoUrl ? ' · + vidéo' : ''}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-outline !px-3 text-xs" onClick={() => setEditing(outfit.id)}>Modifier</button>
                <button type="button" className="btn btn-outline !px-3 text-xs" onClick={() => void toggleOutfitPublishedAdmin(outfit.id, !outfit.published).then(() => { toast.success(outfit.published ? 'Tenue masquée.' : 'Tenue publiée.'); return reload() })}>
                  {outfit.published ? 'Masquer' : 'Publier'}
                </button>
                <button type="button" className="btn btn-outline !px-2.5 text-xs" disabled={index === 0} aria-label="Monter" onClick={() => void swapOrder(index, -1)}><ArrowUp size={14} /></button>
                <button type="button" className="btn btn-outline !px-2.5 text-xs" disabled={index === outfits.length - 1} aria-label="Descendre" onClick={() => void swapOrder(index, 1)}><ArrowDown size={14} /></button>
                <button
                  type="button"
                  className="btn btn-outline !px-3 text-xs text-terracotta"
                  onClick={() => setPendingDelete(outfit)}
                >
                  <Trash2 size={14} />Supprimer
                </button>
              </div>
            </article>
            )
          })}
          </div>
        </div>
      )}

      {confirmBulkDelete && (
        <ConfirmModal
          title={`Supprimer ${selectedIds.size} tenue(s) ?`}
          message="Toutes les tenues sélectionnées et leurs images seront définitivement supprimées."
          confirmLabel="Supprimer tout"
          busy={bulkBusy}
          onCancel={() => setConfirmBulkDelete(false)}
          onConfirm={() => void runBulkDelete()}
        />
      )}

      {pendingDelete && (
        <ConfirmModal
          title="Supprimer cette tenue ?"
          message={`« ${pendingDelete.name} » (${pendingDelete.reference}) et ses images seront définitivement supprimées.`}
          confirmLabel="Supprimer"
          busy={deleting}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            setDeleting(true)
            void deleteOutfitAdmin(pendingDelete)
              .then(() => { toast.success(`« ${pendingDelete.name} » supprimée.`); setPendingDelete(null); return reload() })
              .catch((c) => { const msg = c instanceof Error ? c.message : 'Suppression impossible.'; setError(msg); toast.error(msg) })
              .finally(() => setDeleting(false))
          }}
        />
      )}
    </section>
  )
}
