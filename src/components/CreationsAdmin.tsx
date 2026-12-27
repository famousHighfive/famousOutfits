import { ImagePlus, Link2, Pencil, Play, Plus, Trash2, Upload, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { formatLocalDate } from '../lib/format'
import { uploadCreationImage, uploadPublicVideo } from '../lib/images'
import {
  deleteCreationAdmin,
  fetchAllCreationsAdmin,
  saveCreationAdmin,
  type Creation,
  type CreationPhoto,
} from '../lib/store'
import { isDirectVideoUrl } from '../lib/video'
import { safeExternalUrl } from '../theme'
import AdminHelpGuide from './AdminHelpGuide'
import BulkActionBar from './BulkActionBar'
import ConfirmModal from './ConfirmModal'
import { useToast } from './ToastProvider'
import UploadLoader from './UploadLoader'

const CREATIONS_HELP = [
  { title: 'Ajouter les médias', text: 'Cliquez sur Nouvelle pour téléverser jusqu’à 5 photos du modèle porté par la cliente, ou une vidéo.', target: '[data-tour="creation-add"]' },
  { title: 'Valoriser la cliente', text: 'Les champs promo activité et petit mot sont optionnels et s’affichent sur la fiche publique.' },
  { title: 'Publier en un clic', text: 'Gérez la visibilité ou modifiez chaque réalisation depuis la liste ci-dessous.', target: '[data-tour="creation-list"]' },
]

const MAX_PHOTOS = 5

function CreationForm({
  creation,
  onDone,
  onCancel,
}: {
  creation?: Creation
  onDone: () => void
  onCancel: () => void
}) {
  const [title, setTitle] = useState(creation?.title ?? '')
  const [fabric, setFabric] = useState(creation?.fabric ?? '')
  const [description, setDescription] = useState(creation?.description ?? '')
  const [photos, setPhotos] = useState<CreationPhoto[]>(creation?.photos ?? [])
  const [videoUrl, setVideoUrl] = useState(creation?.videoUrl ?? '')
  const [clientName, setClientName] = useState(creation?.clientName ?? '')
  const [clientPromo, setClientPromo] = useState(creation?.clientPromo ?? '')
  const [clientNote, setClientNote] = useState(creation?.clientNote ?? '')
  const [date, setDate] = useState(() => creation?.date ?? new Date().toISOString().slice(0, 10))
  const [published, setPublished] = useState(creation?.published ?? true)
  const [photoLink, setPhotoLink] = useState('')
  const [removedUrls, setRemovedUrls] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [uploadingMedia, setUploadingMedia] = useState(false)
  const [error, setError] = useState('')

  const remaining = MAX_PHOTOS - photos.length

  const uploadPhotos = async (files: FileList | null) => {
    if (!files?.length) return
    if (remaining <= 0) { setError(`Maximum ${MAX_PHOTOS} photos par post.`); return }
    const slice = Array.from(files).slice(0, remaining)
    setUploadingMedia(true); setError('')
    try {
      const additions: CreationPhoto[] = []
      for (const file of slice) {
        const url = await uploadCreationImage(file)
        additions.push({ url, label: '', kind: 'realisation' })
      }
      setPhotos((curr) => [...curr, ...additions])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Upload impossible.')
    } finally { setUploadingMedia(false) }
  }

  const addPhotoByLink = () => {
    setError('')
    if (remaining <= 0) { setError(`Maximum ${MAX_PHOTOS} photos par post.`); return }
    const safe = safeExternalUrl(photoLink)
    if (!safe) { setError('Collez un lien image valide (https://...).'); return }
    setPhotos((curr) => [...curr, { url: safe, label: '', kind: 'realisation' }])
    setPhotoLink('')
  }

  const uploadVideo = async (file?: File) => {
    if (!file) return
    setUploadingMedia(true); setError('')
    try {
      const url = await uploadPublicVideo(file, 'realisation-photos')
      if (videoUrl) setRemovedUrls((curr) => [...curr, videoUrl])
      setVideoUrl(url)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Vidéo non téléversée.')
    } finally { setUploadingMedia(false) }
  }

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (!title.trim()) { setError('Donnez un titre à cette réalisation.'); return }
    const cleanVideo = videoUrl.trim()
    if (photos.length === 0 && !cleanVideo) {
      setError('Ajoutez au moins une photo ou une vidéo pour cette réalisation.')
      return
    }
    if (cleanVideo && !safeExternalUrl(cleanVideo)) {
      setError('Le lien vidéo doit commencer par https:// ou http://.')
      return
    }
    setBusy(true); setError('')
    try {
      await saveCreationAdmin(
        {
          id: creation?.id,
          title: title.trim(),
          fabric: fabric.trim(),
          description: description.trim(),
          photos: photos.slice(0, MAX_PHOTOS).map((p) => ({ ...p, kind: 'realisation' })),
          videoUrl: cleanVideo,
          clientName: clientName.trim() || null,
          clientPromo: clientPromo.trim(),
          clientNote: clientNote.trim(),
          date,
          published,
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
          <h3 className="font-display text-3xl font-bold">{creation ? 'Modifier la réalisation' : 'Nouvelle réalisation cliente'}</h3>
          <p className="text-xs text-muted mt-1">Ajoutez jusqu’à 5 photos au post (le modèle sur la cliente, les détails, etc.).</p>
        </div>
        <button type="button" className="btn btn-outline text-sm shrink-0" onClick={onCancel}><X size={15} />Annuler</button>
      </div>

      {/* Bloc médias (photos OU vidéo) mis en avant tout en haut */}
      {uploadingMedia ? (
        <UploadLoader label="Téléversement des médias en cours…" />
      ) : (
      <div className="bg-cream rounded-2xl p-4 space-y-4 border border-terracotta/20">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-semibold flex items-center gap-2">
                <ImagePlus size={18} className="text-terracotta" />
                Photos du modèle ({photos.length}/{MAX_PHOTOS}) — optionnel si vidéo
              </h4>
              <p className="text-xs text-muted mt-0.5">Ajoutez jusqu’à {MAX_PHOTOS} photos glissables comme sur Instagram.</p>
            </div>
            <label className={`btn btn-primary !px-3.5 text-xs shrink-0 ${remaining <= 0 || busy ? 'opacity-50 pointer-events-none' : 'cursor-pointer'}`}>
              <Upload size={14} />Ajouter des photos ({remaining} max)
              <input type="file" accept="image/*" multiple className="sr-only" disabled={remaining <= 0 || busy} onChange={(e) => { void uploadPhotos(e.target.files); e.target.value = '' }} />
            </label>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              className="input !min-h-11 text-sm"
              type="url"
              value={photoLink}
              onChange={(e) => setPhotoLink(e.target.value)}
              placeholder="Ou coller le lien d’une photo (https://...)"
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addPhotoByLink() } }}
            />
            <button type="button" className="btn btn-outline !min-h-11 text-xs shrink-0" disabled={remaining <= 0} onClick={addPhotoByLink}>
              <Link2 size={14} />Ajouter le lien
            </button>
          </div>

          {photos.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
              {photos.map((photo, index) => (
                <div key={index} className="relative rounded-2xl overflow-hidden bg-surface border border-line group">
                  <img src={photo.url} alt={`Photo ${index + 1}`} className="w-full aspect-square object-cover" />
                  <span className="absolute top-1.5 left-1.5 chip bg-black/65 text-white !text-[10px] !px-2 !py-0.5">
                    {index + 1}
                  </span>
                  <button
                    type="button"
                    aria-label={`Retirer la photo ${index + 1}`}
                    onClick={() => { setRemovedUrls((u) => [...u, photo.url]); setPhotos((curr) => curr.filter((_, i) => i !== index)) }}
                    className="absolute top-1.5 right-1.5 w-8 h-8 rounded-full bg-black/70 text-white grid place-items-center cursor-pointer hover:bg-red-600 transition"
                  >
                    <Trash2 size={14} />
                  </button>
                  <input
                    className="w-full px-2 py-1.5 text-[11px] bg-surface border-t border-line focus:outline-none"
                    value={photo.label}
                    onChange={(e) => setPhotos((curr) => curr.map((p, i) => i === index ? { ...p, label: e.target.value } : p))}
                    placeholder="Légende (opt.)"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 rounded-2xl border border-dashed border-line bg-surface/60 text-center text-xs text-muted flex flex-col items-center gap-1.5">
              <ImagePlus size={20} className="text-terracotta" />
              <span>Aucune photo (facultatif si vous ajoutez une vidéo ci-dessous).</span>
            </div>
          )}
        </div>

        {/* Vidéo optionnelle dans le même bloc médias */}
        <div className="border-t border-line/80 pt-3 space-y-2.5">
          <h4 className="font-semibold text-sm flex items-center gap-2"><Play size={16} className="text-terracotta" />Vidéo du modèle (optionnel si photo)</h4>
          <div className="flex flex-col sm:flex-row gap-2">
            <input className="input !min-h-11 text-sm" type="url" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="Lien YouTube, TikTok, Instagram…" />
            <label className="btn btn-outline !min-h-11 text-xs cursor-pointer shrink-0">
              <Upload size={14} />Téléverser
              <input type="file" accept="video/mp4,video/webm,video/quicktime" className="sr-only" disabled={busy} onChange={(e) => { void uploadVideo(e.target.files?.[0]); e.target.value = '' }} />
            </label>
          </div>
          {videoUrl && (
            <div className="flex items-center justify-between gap-2 bg-surface p-2.5 rounded-xl border border-line">
              <span className="text-xs text-muted truncate">{isDirectVideoUrl(videoUrl) ? 'Vidéo prête' : videoUrl}</span>
              <button type="button" className="text-xs font-semibold text-terracotta cursor-pointer shrink-0" onClick={() => { setRemovedUrls((u) => [...u, videoUrl]); setVideoUrl('') }}>
                Retirer
              </button>
            </div>
          )}
        </div>
      </div>
      )}

      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm font-semibold">
          Titre du modèle
          <input className="input mt-1" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Ensemble jupe & boléro wax" required />
        </label>
        <label className="text-sm font-semibold">
          Tissu (optionnel)
          <input className="input mt-1" value={fabric} onChange={(e) => setFabric(e.target.value)} placeholder="Ex. Wax Vlisco, Bazin brodé, Satin…" />
        </label>
      </div>

      <label className="block text-sm font-semibold">
        Détails sur la tenue
        <textarea className="input mt-1 min-h-20" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Coupe, finitions, occasion de la cliente…" />
      </label>

      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm font-semibold">
          Nom ou prénom de la cliente (optionnel)
          <input className="input mt-1" value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Ex. Mariam (laisser vide si discret)" />
        </label>
        <label className="text-sm font-semibold">
          Date de création
          <input className="input mt-1" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm font-semibold">
          Promouvoir l’activité de la cliente (optionnel)
          <textarea className="input mt-1 min-h-20 text-sm" value={clientPromo} onChange={(e) => setClientPromo(e.target.value)} placeholder="Ex. Elle vend de délicieux gâteaux à Cotonou — @soncompte" />
        </label>
        <label className="text-sm font-semibold">
          Petit mot à la cliente (optionnel)
          <textarea className="input mt-1 min-h-20 text-sm" value={clientNote} onChange={(e) => setClientNote(e.target.value)} placeholder="Ex. Merci pour ta confiance ! Tu étais radieuse…" />
        </label>
      </div>

      <label className="flex items-center gap-3 min-h-11 text-sm font-semibold cursor-pointer">
        <input type="checkbox" className="w-5 h-5 accent-terracotta" checked={published} onChange={(e) => setPublished(e.target.checked)} />
        Publier dans mes réalisations
      </label>

      {error && <p className="text-sm text-terracotta" role="alert">{error}</p>}
      <button className="btn btn-primary w-full" type="submit" disabled={busy || uploadingMedia}>
        {uploadingMedia ? 'Envoi média en cours…' : busy ? 'Enregistrement…' : 'Enregistrer la réalisation'}
      </button>
    </form>
  )
}

export default function CreationsAdmin() {
  const toast = useToast()
  const [creations, setCreations] = useState<Creation[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Creation | null>(null)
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

  const toggleAllCreations = () => {
    setSelectedIds((prev) =>
      prev.size === creations.length ? new Set() : new Set(creations.map((c) => c.id)),
    )
  }

  const runBulkPublish = async (published: boolean) => {
    const targets = creations.filter((c) => selectedIds.has(c.id))
    if (targets.length === 0) return
    setBulkBusy(true)
    try {
      await Promise.all(targets.map((c) => saveCreationAdmin({ ...c, published })))
      toast.success(`${targets.length} réalisation(s) ${published ? 'publiée(s)' : 'masquée(s)'}.`)
      setSelectedIds(new Set())
      await reload()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Action impossible.')
    } finally { setBulkBusy(false) }
  }

  const runBulkDelete = async () => {
    const targets = creations.filter((c) => selectedIds.has(c.id))
    setBulkBusy(true)
    try {
      await Promise.all(targets.map((c) => deleteCreationAdmin(c)))
      toast.success(`${targets.length} réalisation(s) supprimée(s).`)
      setSelectedIds(new Set())
      setConfirmBulkDelete(false)
      await reload()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Suppression impossible.')
    } finally { setBulkBusy(false) }
  }

  const reload = async () => {
    setError('')
    try { setCreations(await fetchAllCreationsAdmin()) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Chargement impossible.') }
    finally { setLoading(false) }
  }

  useEffect(() => { void reload() }, [])

  if (loading) return <div className="card p-6 text-sm text-muted">Chargement des réalisations…</div>

  if (editing) {
    const creation = editing === 'new' ? undefined : creations.find((item) => item.id === editing)
    return <CreationForm key={editing} creation={creation} onDone={() => { setEditing(null); void reload() }} onCancel={() => setEditing(null)} />
  }

  return (
    <section className="space-y-4">
      <AdminHelpGuide
        storageKey="realisations"
        heading="Comment publier une réalisation cliente ?"
        steps={CREATIONS_HELP}
      />

      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold">Mes réalisations</h2>
          <p className="text-sm text-muted mt-1">Postez vos créations portées par vos clientes (jusqu’à 5 photos glissables).</p>
        </div>
        <button data-tour="creation-add" type="button" className="btn btn-primary !px-3.5 text-sm shrink-0" onClick={() => setEditing('new')}>
          <Plus size={16} />Nouvelle
        </button>
      </div>

      {error && <p className="card p-3 text-sm text-terracotta" role="alert">{error}</p>}

      {creations.length === 0 ? (
        <div className="card p-6 text-center text-muted text-sm">Aucune réalisation ajoutée pour le moment.</div>
      ) : (
        <div className="space-y-3">
          <BulkActionBar
            totalCount={creations.length}
            selectedCount={selectedIds.size}
            onToggleAll={toggleAllCreations}
            onClear={() => setSelectedIds(new Set())}
          >
            <button type="button" disabled={bulkBusy} className="btn btn-outline !min-h-8 !px-3 text-xs" onClick={() => void runBulkPublish(true)}>Publier</button>
            <button type="button" disabled={bulkBusy} className="btn btn-outline !min-h-8 !px-3 text-xs" onClick={() => void runBulkPublish(false)}>Masquer</button>
            <button type="button" disabled={bulkBusy} className="btn btn-outline !min-h-8 !px-3 text-xs text-terracotta" onClick={() => setConfirmBulkDelete(true)}>
              <Trash2 size={13} />Supprimer
            </button>
          </BulkActionBar>
          <div data-tour="creation-list" className="grid gap-3">
          {creations.map((creation) => {
            const isSelected = selectedIds.has(creation.id)
            return (
            <article key={creation.id} className={`card p-4 space-y-3 transition ${isSelected ? 'border-terracotta ring-1 ring-terracotta/30' : ''}`}>
              <div className="flex gap-3">
                <label className="pt-1 shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-terracotta"
                    checked={isSelected}
                    onChange={() => toggleSelect(creation.id)}
                    aria-label={`Sélectionner ${creation.title}`}
                  />
                </label>
                {creation.photos[0]?.url ? (
                  <img src={creation.photos[0].url} alt="" className="w-20 h-20 rounded-xl object-cover bg-cream shrink-0" />
                ) : (
                  <span className="w-20 h-20 rounded-xl bg-cream grid place-items-center text-muted shrink-0"><ImagePlus size={22} /></span>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{creation.title}</h3>
                    <span className={`chip ${creation.published ? 'bg-green-100 text-green-800' : 'bg-cream text-muted'}`}>
                      {creation.published ? 'Publiée' : 'Masquée'}
                    </span>
                  </div>
                  <p className="text-xs text-muted mt-1">
                    {creation.clientName || 'Cliente discrète'} · {creation.photos.length} photo(s) · {formatLocalDate(creation.date)}
                  </p>
                  {creation.clientPromo && <p className="text-xs text-terracotta mt-0.5 line-clamp-1">Promo : {creation.clientPromo}</p>}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-outline !px-3 text-xs" onClick={() => setEditing(creation.id)}>
                  <Pencil size={14} />Modifier
                </button>
                <button type="button" className="btn btn-outline !px-3 text-xs" onClick={() => void saveCreationAdmin({ ...creation, published: !creation.published }).then(() => { toast.success(creation.published ? 'Réalisation masquée.' : 'Réalisation publiée.'); return reload() })}>
                  {creation.published ? 'Masquer' : 'Publier'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline !px-3 text-xs text-terracotta"
                  onClick={() => setPendingDelete(creation)}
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
          title={`Supprimer ${selectedIds.size} réalisation(s) ?`}
          message="Toutes les réalisations sélectionnées et leurs médias seront définitivement retirés."
          confirmLabel="Supprimer tout"
          busy={bulkBusy}
          onCancel={() => setConfirmBulkDelete(false)}
          onConfirm={() => void runBulkDelete()}
        />
      )}

      {pendingDelete && (
        <ConfirmModal
          title="Supprimer cette réalisation ?"
          message={`« ${pendingDelete.title} » et ses médias seront définitivement retirés.`}
          confirmLabel="Supprimer"
          busy={deleting}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            setDeleting(true)
            void deleteCreationAdmin(pendingDelete)
              .then(() => { toast.success(`« ${pendingDelete.title} » supprimée.`); setPendingDelete(null); return reload() })
              .catch((c) => { const msg = c instanceof Error ? c.message : 'Suppression impossible.'; setError(msg); toast.error(msg) })
              .finally(() => setDeleting(false))
          }}
        />
      )}
    </section>
  )
}
