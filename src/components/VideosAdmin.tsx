import { ArrowDown, ArrowUp, ExternalLink, Pencil, Play, Plus, Trash2, Upload, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { uploadOutfitVideo } from '../lib/images'
import { deleteVideoAdmin, fetchAllVideosAdmin, saveVideoAdmin, toggleVideoPublishedAdmin, updateVideoOrderAdmin, type VideoItem } from '../lib/store'
import { isDirectVideoUrl } from '../lib/video'
import { safeExternalUrl } from '../theme'
import AdminHelpGuide from './AdminHelpGuide'
import BulkActionBar from './BulkActionBar'
import ConfirmModal from './ConfirmModal'
import { useToast } from './ToastProvider'
import UploadLoader from './UploadLoader'

const VIDEOS_HELP = [
  { title: 'Ajouter une vidéo', text: 'Cliquez sur Nouvelle, saisissez un titre et collez un lien YouTube/TikTok/Instagram ou téléversez un fichier.', target: '[data-tour="video-add"]' },
  { title: 'Changer l’ordre', text: 'Utilisez les flèches Monter et Descendre sur chaque carte pour choisir les vidéos mises en avant.', target: '[data-tour="video-list"]' },
  { title: 'Partager facilement', text: 'Chaque vidéo publiée dispose de sa propre page avec QR code permanent téléchargeable.' },
]

function makeAutoSlug(title: string): string {
  const base = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32) || 'video'
  const rand = Math.random().toString(36).slice(2, 7)
  return `${base}-${rand}`
}

function VideoForm({
  video,
  defaultOrder,
  onDone,
  onCancel,
}: {
  video?: VideoItem
  defaultOrder: number
  onDone: () => void
  onCancel: () => void
}) {
  const [title, setTitle] = useState(video?.title ?? '')
  const [description, setDescription] = useState(video?.description ?? '')
  const [url, setUrl] = useState(video?.url ?? '')
  const [published, setPublished] = useState(video?.published ?? true)
  const [busy, setBusy] = useState(false)
  const [uploadingMedia, setUploadingMedia] = useState(false)
  const [error, setError] = useState('')

  const uploadFile = async (file?: File) => {
    if (!file) return
    setUploadingMedia(true); setError('')
    try { setUrl(await uploadOutfitVideo(file)) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Upload impossible.') }
    finally { setUploadingMedia(false) }
  }

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (!title.trim()) { setError('Donnez un titre à la vidéo.'); return }
    if (!safeExternalUrl(url)) { setError('Collez un lien valide ou téléversez une vidéo.'); return }
    setBusy(true); setError('')
    try {
      await saveVideoAdmin({
        id: video?.id,
        title: title.trim(),
        slug: video?.slug || makeAutoSlug(title),
        description: description.trim(),
        url: url.trim(),
        order: video?.order ?? defaultOrder,
        published,
      })
      onDone()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Enregistrement impossible.')
    } finally { setBusy(false) }
  }

  const previewUrl = safeExternalUrl(url)

  return (
    <form onSubmit={(e) => void save(e)} className="card p-5 sm:p-6 space-y-4 animate-fade-up">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-3xl font-bold">{video ? 'Modifier la vidéo' : 'Nouvelle vidéo'}</h3>
          <p className="text-xs text-muted mt-1">Ajoutez un tuto ou une coulisse avec un lien ou un fichier vidéo.</p>
        </div>
        <button type="button" className="btn btn-outline text-sm shrink-0" onClick={onCancel}><X size={15} />Annuler</button>
      </div>

      <label className="block text-sm font-semibold">
        Titre de la vidéo
        <input className="input mt-1" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Comment porter le top croisé de 3 façons" required />
      </label>

      <label className="block text-sm font-semibold">
        Description
        <textarea className="input mt-1 min-h-24" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Expliquez en quelques mots ce que montre ce tuto…" />
      </label>

      {uploadingMedia ? (
        <UploadLoader label="Téléversement de la vidéo en cours…" />
      ) : (
      <div className="bg-cream rounded-2xl p-4 space-y-3">
        <label className="block text-sm font-semibold">
          Lien vidéo (YouTube, TikTok, Instagram) ou fichier uploadé
          <input className="input mt-1" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=... ou TikTok/Instagram" />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <label className="btn btn-outline text-sm cursor-pointer">
            <Upload size={15} />
            Téléverser une vidéo (max 20 Mo)
            <input type="file" accept="video/mp4,video/webm,video/quicktime" className="sr-only" disabled={busy || uploadingMedia} onChange={(e) => { void uploadFile(e.target.files?.[0]); e.target.value = '' }} />
          </label>
          {previewUrl && !isDirectVideoUrl(previewUrl) && (
            <a className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta underline underline-offset-4" href={previewUrl} target="_blank" rel="noopener noreferrer">
              Vérifier le lien<ExternalLink size={14} />
            </a>
          )}
        </div>
        {previewUrl && isDirectVideoUrl(previewUrl) && (
          <video src={previewUrl} controls playsInline className="w-full max-h-56 rounded-xl bg-black" />
        )}
      </div>
      )}

      <label className="flex items-center gap-3 min-h-11 text-sm font-semibold cursor-pointer">
        <input type="checkbox" className="w-5 h-5 accent-terracotta" checked={published} onChange={(e) => setPublished(e.target.checked)} />
        Publier cette vidéo
      </label>

      {error && <p className="text-sm text-terracotta" role="alert">{error}</p>}
      <button className="btn btn-primary w-full" type="submit" disabled={busy || uploadingMedia}>
        {uploadingMedia ? 'Envoi média en cours…' : busy ? 'Enregistrement…' : 'Enregistrer la vidéo'}
      </button>
    </form>
  )
}

export default function VideosAdmin() {
  const toast = useToast()
  const [videos, setVideos] = useState<VideoItem[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [pendingDelete, setPendingDelete] = useState<VideoItem | null>(null)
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

  const toggleAllVideos = () => {
    setSelectedIds((prev) =>
      prev.size === videos.length ? new Set() : new Set(videos.map((v) => v.id)),
    )
  }

  const runBulkPublish = async (published: boolean) => {
    const targets = videos.filter((v) => selectedIds.has(v.id))
    if (targets.length === 0) return
    setBulkBusy(true)
    try {
      await Promise.all(targets.map((v) => toggleVideoPublishedAdmin(v.id, published)))
      toast.success(`${targets.length} vidéo(s) ${published ? 'publiée(s)' : 'masquée(s)'}.`)
      setSelectedIds(new Set())
      await reload()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Action impossible.')
    } finally { setBulkBusy(false) }
  }

  const runBulkDelete = async () => {
    const targets = videos.filter((v) => selectedIds.has(v.id))
    setBulkBusy(true)
    try {
      await Promise.all(targets.map((v) => deleteVideoAdmin(v)))
      toast.success(`${targets.length} vidéo(s) supprimée(s).`)
      setSelectedIds(new Set())
      setConfirmBulkDelete(false)
      await reload()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Suppression impossible.')
    } finally { setBulkBusy(false) }
  }

  const reload = async () => {
    setError('')
    try { setVideos(await fetchAllVideosAdmin()) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Chargement impossible.') }
    finally { setLoading(false) }
  }

  useEffect(() => { void reload() }, [])

  const swapOrder = async (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= videos.length) return
    const next = [...videos]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    try {
      await Promise.all(next.map((item, idx) => updateVideoOrderAdmin(item.id, idx + 1)))
      await reload()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Réordonnancement impossible.')
    }
  }

  if (loading) return <div className="card p-6 text-sm text-muted">Chargement des vidéos…</div>

  if (editing) {
    const video = editing === 'new' ? undefined : videos.find((item) => item.id === editing)
    return (
      <VideoForm
        key={editing}
        video={video}
        defaultOrder={videos.length + 1}
        onDone={() => { setEditing(null); void reload() }}
        onCancel={() => setEditing(null)}
      />
    )
  }

  return (
    <section className="space-y-4">
      <AdminHelpGuide
        storageKey="videos"
        heading="Comment gérer vos vidéos & tutos ?"
        steps={VIDEOS_HELP}
      />

      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold">Mes vidéos & tutos</h2>
          <p className="text-sm text-muted mt-1">Tutos, astuces et coulisses de l’atelier (lien ou fichier vidéo).</p>
        </div>
        <button data-tour="video-add" type="button" className="btn btn-primary !px-3.5 text-sm shrink-0" onClick={() => setEditing('new')}>
          <Plus size={16} />Nouvelle
        </button>
      </div>

      {error && <p className="card p-3 text-sm text-terracotta" role="alert">{error}</p>}

      {videos.length === 0 ? (
        <div className="card p-6 text-center text-muted text-sm">Aucune vidéo ajoutée pour le moment.</div>
      ) : (
        <div className="space-y-3">
          <BulkActionBar
            totalCount={videos.length}
            selectedCount={selectedIds.size}
            onToggleAll={toggleAllVideos}
            onClear={() => setSelectedIds(new Set())}
          >
            <button type="button" disabled={bulkBusy} className="btn btn-outline !min-h-8 !px-3 text-xs" onClick={() => void runBulkPublish(true)}>Publier</button>
            <button type="button" disabled={bulkBusy} className="btn btn-outline !min-h-8 !px-3 text-xs" onClick={() => void runBulkPublish(false)}>Masquer</button>
            <button type="button" disabled={bulkBusy} className="btn btn-outline !min-h-8 !px-3 text-xs text-terracotta" onClick={() => setConfirmBulkDelete(true)}>
              <Trash2 size={13} />Supprimer
            </button>
          </BulkActionBar>
          <div data-tour="video-list" className="grid gap-3">
          {videos.map((video, index) => {
            const isSelected = selectedIds.has(video.id)
            return (
            <article key={video.id} className={`card p-4 space-y-3 transition ${isSelected ? 'border-terracotta ring-1 ring-terracotta/30' : ''}`}>
              <div className="flex gap-3 items-center">
                <label className="shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-terracotta"
                    checked={isSelected}
                    onChange={() => toggleSelect(video.id)}
                    aria-label={`Sélectionner ${video.title}`}
                  />
                </label>
                <span className="w-12 h-12 rounded-full surface-contrast grid place-items-center shrink-0">
                  <Play size={19} fill="currentColor" />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{video.title}</h3>
                    <span className={`chip ${video.published ? 'bg-green-100 text-green-800' : 'bg-cream text-muted'}`}>
                      {video.published ? 'Publiée' : 'Masquée'}
                    </span>
                  </div>
                  {video.description && <p className="text-xs text-muted line-clamp-1 mt-0.5">{video.description}</p>}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-outline !px-3 text-xs" onClick={() => setEditing(video.id)}>
                  <Pencil size={14} />Modifier
                </button>
                <button type="button" className="btn btn-outline !px-3 text-xs" onClick={() => void toggleVideoPublishedAdmin(video.id, !video.published).then(() => { toast.success(video.published ? 'Vidéo masquée.' : 'Vidéo publiée.'); return reload() })}>
                  {video.published ? 'Masquer' : 'Publier'}
                </button>
                <button type="button" className="btn btn-outline !px-2.5 text-xs" disabled={index === 0} aria-label="Monter" onClick={() => void swapOrder(index, -1)}>
                  <ArrowUp size={14} />
                </button>
                <button type="button" className="btn btn-outline !px-2.5 text-xs" disabled={index === videos.length - 1} aria-label="Descendre" onClick={() => void swapOrder(index, 1)}>
                  <ArrowDown size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-outline !px-3 text-xs text-terracotta"
                  onClick={() => setPendingDelete(video)}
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
          title={`Supprimer ${selectedIds.size} vidéo(s) ?`}
          message="Toutes les vidéos sélectionnées seront définitivement retirées."
          confirmLabel="Supprimer tout"
          busy={bulkBusy}
          onCancel={() => setConfirmBulkDelete(false)}
          onConfirm={() => void runBulkDelete()}
        />
      )}

      {pendingDelete && (
        <ConfirmModal
          title="Supprimer cette vidéo ?"
          message={`La vidéo « ${pendingDelete.title} » sera définitivement retirée.`}
          confirmLabel="Supprimer"
          busy={deleting}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            setDeleting(true)
            void deleteVideoAdmin(pendingDelete)
              .then(() => { toast.success(`« ${pendingDelete.title} » supprimée.`); setPendingDelete(null); return reload() })
              .catch((c) => { const msg = c instanceof Error ? c.message : 'Suppression impossible.'; setError(msg); toast.error(msg) })
              .finally(() => setDeleting(false))
          }}
        />
      )}
    </section>
  )
}
