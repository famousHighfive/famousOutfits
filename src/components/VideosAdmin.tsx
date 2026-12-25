import { ExternalLink, ImagePlus, Pencil, Play, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { uploadOutfitImage } from '../lib/images'
import { deleteVideoAdmin, fetchAllVideosAdmin, saveVideoAdmin, toggleVideoPublishedAdmin, type VideoItem } from '../lib/store'
import { safeExternalUrl } from '../theme'

function slugify(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function VideoForm({
  video,
  existingVideos,
  onDone,
  onCancel,
}: {
  video?: VideoItem
  existingVideos: VideoItem[]
  onDone: () => void
  onCancel: () => void
}) {
  const [title, setTitle] = useState(video?.title ?? '')
  const [slug, setSlug] = useState(video?.slug ?? '')
  const [description, setDescription] = useState(video?.description ?? '')
  const [url, setUrl] = useState(video?.url ?? '')
  const [coverUrl, setCoverUrl] = useState(video?.coverUrl ?? '')
  const [published, setPublished] = useState(video?.published ?? true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const uploadCover = async (file?: File) => {
    if (!file) return
    setBusy(true); setError('')
    try { setCoverUrl(await uploadOutfitImage(file)) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Image non téléversée.') }
    finally { setBusy(false) }
  }

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (!safeExternalUrl(url)) { setError('Collez une URL http:// ou https:// valide.'); return }
    if (!title.trim()) { setError('Donnez un titre à la vidéo.'); return }
    const finalSlug = slugify(slug || title)
    if (!finalSlug) { setError('Le slug est invalide.'); return }
    if (existingVideos.some((item) => item.slug === finalSlug && item.id !== video?.id)) {
      setError('Ce slug est déjà utilisé.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await saveVideoAdmin({
        id: video?.id,
        title: title.trim(),
        slug: finalSlug,
        description: description.trim(),
        url: url.trim(),
        coverUrl: coverUrl.trim(),
        published,
      })
      onDone()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Enregistrement impossible.')
    } finally { setBusy(false) }
  }

  const previewUrl = safeExternalUrl(url)

  return (
    <form onSubmit={(e) => void save(e)} className="card p-5 space-y-4 animate-fade-up">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-3xl font-bold">{video ? 'Modifier la vidéo' : 'Nouvelle vidéo'}</h3>
        <button type="button" className="btn btn-outline text-sm" onClick={onCancel}><X size={15} />Annuler</button>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm font-semibold">Titre<input className="input mt-1" value={title} onChange={(e) => setTitle(e.target.value)} required /></label>
        <label className="text-sm font-semibold">Slug<input className="input mt-1" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="coupe-du-top" /></label>
      </div>

      <label className="block text-sm font-semibold">Description<textarea className="input mt-1 min-h-24" value={description} onChange={(e) => setDescription(e.target.value)} /></label>

      <label className="block text-sm font-semibold">
        Lien YouTube, TikTok ou Instagram
        <input className="input mt-1" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" required />
      </label>
      {previewUrl && (
        <a className="inline-flex items-center gap-2 text-sm font-semibold text-terracotta underline underline-offset-4" href={previewUrl} target="_blank" rel="noopener noreferrer">
          Vérifier le lien<ExternalLink size={15} />
        </a>
      )}

      <div className="bg-cream rounded-2xl p-4 flex items-center gap-3">
        {coverUrl ? (
          <img src={coverUrl} alt="Aperçu miniature" className="w-20 h-14 rounded-xl object-cover" />
        ) : (
          <span className="w-20 h-14 rounded-xl bg-surface grid place-items-center text-muted"><ImagePlus size={20} /></span>
        )}
        <label className="btn btn-outline text-sm cursor-pointer">
          {busy ? 'Traitement…' : 'Image de couverture (optionnel)'}
          <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { void uploadCover(e.target.files?.[0]); e.target.value = '' }} />
        </label>
      </div>

      <label className="flex items-center gap-3 min-h-11 text-sm font-semibold cursor-pointer">
        <input type="checkbox" className="w-5 h-5 accent-terracotta" checked={published} onChange={(e) => setPublished(e.target.checked)} />
        Publier cette vidéo
      </label>

      {error && <p className="text-sm text-terracotta" role="alert">{error}</p>}
      <button className="btn btn-primary w-full" type="submit" disabled={busy}>
        {busy ? 'Enregistrement…' : 'Enregistrer la vidéo'}
      </button>
    </form>
  )
}

export default function VideosAdmin() {
  const [videos, setVideos] = useState<VideoItem[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [error, setError] = useState('')

  const reload = async () => {
    setError('')
    try { setVideos(await fetchAllVideosAdmin()) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Chargement impossible.') }
    finally { setLoading(false) }
  }

  useEffect(() => { void reload() }, [])

  if (loading) return <div className="card p-6 text-sm text-muted">Chargement des vidéos…</div>

  if (editing) {
    const video = editing === 'new' ? undefined : videos.find((item) => item.id === editing)
    return (
      <VideoForm
        key={editing}
        video={video}
        existingVideos={videos}
        onDone={() => { setEditing(null); void reload() }}
        onCancel={() => setEditing(null)}
      />
    )
  }

  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold">Vidéos</h2>
          <p className="text-sm text-muted mt-1">Liens externes intégrés sur `/videos/:slug` avec QR code permanent.</p>
        </div>
        <button type="button" className="btn btn-primary !px-3.5 text-sm shrink-0" onClick={() => setEditing('new')}>
          <Plus size={16} />Nouvelle
        </button>
      </div>

      {error && <p className="card p-3 text-sm text-terracotta" role="alert">{error}</p>}

      {videos.length === 0 ? (
        <div className="card p-6 text-center text-muted">Aucune vidéo pour le moment.</div>
      ) : (
        <div className="grid gap-3">
          {videos.map((video) => (
            <article key={video.id} className="card p-4 space-y-3">
              <div className="flex gap-3">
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
                  <p className="text-xs text-muted mt-1">/videos/{video.slug}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-outline !px-3 text-xs" onClick={() => setEditing(video.id)}>
                  <Pencil size={14} />Modifier
                </button>
                <button type="button" className="btn btn-outline !px-3 text-xs" onClick={() => void toggleVideoPublishedAdmin(video.id, !video.published).then(reload)}>
                  {video.published ? 'Masquer' : 'Publier'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline !px-3 text-xs text-terracotta"
                  onClick={() => {
                    if (!window.confirm(`Supprimer « ${video.title} » ?`)) return
                    void deleteVideoAdmin(video).then(reload).catch((c) => setError(c instanceof Error ? c.message : 'Erreur'))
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
