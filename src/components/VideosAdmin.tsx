import { useState, type FormEvent } from 'react'
import { ExternalLink, Pencil, Play, Plus, Trash2, X } from 'lucide-react'
import { store, type VideoItem } from '../lib/store'

interface VideoDraft { id?: string; title: string; slug: string; description: string; url: string; published: boolean }

function slugify(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function VideoForm({ video, onDone, onCancel }: { video?: VideoItem; onDone: () => void; onCancel: () => void }) {
  const [draft, setDraft] = useState<VideoDraft>({ id: video?.id, title: video?.title ?? '', slug: video?.slug ?? '', description: video?.description ?? '', url: video?.url ?? '', published: video?.published ?? true })
  const [error, setError] = useState('')
  const save = (event: FormEvent) => {
    event.preventDefault()
    let parsed: URL
    try { parsed = new URL(draft.url) } catch { setError('Collez une URL valide pour la vidéo.'); return }
    if (!['http:', 'https:'].includes(parsed.protocol)) { setError('Utilisez une URL http ou https.'); return }
    if (!draft.title.trim()) { setError('Donnez un titre à la vidéo.'); return }
    const slug = slugify(draft.slug || draft.title)
    if (!slug) { setError('Le lien de la vidéo doit contenir un slug.'); return }
    const saved: VideoItem = { id: draft.id ?? crypto.randomUUID(), title: draft.title.trim(), slug, description: draft.description.trim(), url: draft.url.trim(), published: draft.published }
    if (store.allVideos.some((item) => item.slug === slug && item.id !== saved.id)) { setError('Ce slug est déjà utilisé.'); return }
    store.update((db) => {
      const index = db.videos.findIndex((item) => item.id === saved.id)
      if (index >= 0) db.videos[index] = saved
      else db.videos.push(saved)
    })
    onDone()
  }
  return (
    <form onSubmit={save} className="card p-5 space-y-4 animate-fade-up">
      <div className="flex items-center justify-between gap-3"><div><h3 className="font-display text-3xl font-bold">{video ? 'Modifier la vidéo' : 'Nouvelle vidéo de démonstration'}</h3><p className="text-sm text-muted mt-1">Collez le lien YouTube, TikTok ou Instagram de la démonstration.</p></div><button type="button" className="btn btn-outline !min-h-10 !py-2 text-sm" onClick={onCancel}><X size={15} />Annuler</button></div>
      <div className="grid sm:grid-cols-2 gap-3"><label className="text-sm font-semibold">Titre<input className="input mt-1" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Ex. La coupe du top" required /></label><label className="text-sm font-semibold">Slug<input className="input mt-1" value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} placeholder="la-coupe-du-top" /></label></div>
      <label className="block text-sm font-semibold">Description<textarea className="input mt-1 min-h-24" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="Que montre cette démonstration ?" /></label>
      <label className="block text-sm font-semibold">Lien direct de la vidéo<input className="input mt-1" type="url" value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} placeholder="https://www.youtube.com/watch?v=…" required /></label>
      {draft.url && <a className="inline-flex items-center gap-2 text-sm font-semibold text-terracotta underline underline-offset-4" href={draft.url} target="_blank" rel="noreferrer">Vérifier le lien direct<ExternalLink size={15} /></a>}
      <label className="flex items-center gap-3 min-h-11 text-sm font-semibold"><input type="checkbox" className="w-5 h-5 accent-terracotta" checked={draft.published} onChange={(e) => setDraft({ ...draft, published: e.target.checked })} />Publier cette vidéo</label>
      {error && <p className="text-sm text-terracotta" role="alert">{error}</p>}
      <button className="btn btn-primary w-full" type="submit">Enregistrer la vidéo</button>
    </form>
  )
}

export default function VideosAdmin({ refresh }: { refresh: () => void }) {
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const videos = store.allVideos
  if (editing) {
    const video = editing === 'new' ? undefined : videos.find((item) => item.id === editing)
    return <VideoForm key={editing} video={video} onDone={() => { setEditing(null); refresh() }} onCancel={() => setEditing(null)} />
  }
  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-3"><div><h2 className="font-display text-3xl font-bold">Vidéos de démonstration</h2><p className="text-sm text-muted mt-1">Les liens ouvrent la vidéo directement, avec un lecteur plein écran sur le site.</p></div><button className="btn btn-primary !min-h-11 !py-2 !px-3 text-sm shrink-0" onClick={() => setEditing('new')}><Plus size={16} />Nouvelle</button></div>
      <div className="grid gap-3">
        {videos.map((video) => <article key={video.id} className="card p-4"><div className="flex gap-3"><span className="w-12 h-12 rounded-full bg-ink text-white grid place-items-center shrink-0"><Play size={19} fill="currentColor" /></span><div className="flex-1 min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{video.title}</h3><span className={`chip ${video.published ? 'bg-green-100 text-green-800' : 'bg-stone-100 text-stone-500'}`}>{video.published ? 'Publiée' : 'Masquée'}</span></div><p className="text-xs text-muted mt-1">/{video.slug}</p><a href={video.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-terracotta font-semibold mt-2 underline underline-offset-4">Ouvrir la vidéo<ExternalLink size={13} /></a></div></div><div className="flex flex-wrap gap-2 mt-3"><button className="btn btn-outline !min-h-10 !py-2 !px-3 text-xs" onClick={() => setEditing(video.id)}><Pencil size={14} />Modifier</button><button className="btn btn-outline !min-h-10 !py-2 !px-3 text-xs" onClick={() => { store.update((db) => { const item = db.videos.find((entry) => entry.id === video.id); if (item) item.published = !item.published }); refresh() }}>{video.published ? 'Masquer' : 'Publier'}</button><button className="btn btn-outline !min-h-10 !py-2 !px-3 text-xs text-terracotta" onClick={() => { if (window.confirm(`Supprimer « ${video.title} » ?`)) { store.update((db) => { db.videos = db.videos.filter((item) => item.id !== video.id) }); refresh() } }}><Trash2 size={14} />Supprimer</button></div></article>)}
      </div>
    </section>
  )
}
