import { ArrowLeft, ArrowRight, Check, Copy, Download, ExternalLink, Maximize2, Play, QrCode, Share2, X } from 'lucide-react'
import { QRCodeCanvas } from 'qrcode.react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useSettings } from '../components/SettingsContext'
import SupabaseNotice from '../components/SupabaseNotice'
import { usePageMeta } from '../lib/meta'
import { fetchPublicVideoBySlug, fetchPublicVideos, type VideoItem } from '../lib/store'
import { isSupabaseConfigured } from '../lib/supabase'
import { getVideoEmbedUrl, videoProvider } from '../lib/video'
import { safeExternalUrl, waLink } from '../theme'

function QrCard({ value, title }: { value: string; title: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)

  const download = () => {
    const canvas = box.current?.querySelector('canvas')
    if (!canvas) return
    const anchor = document.createElement('a')
    anchor.href = canvas.toDataURL('image/png')
    anchor.download = `famousoutfits-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-qr.png`
    anchor.click()
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch { /* clipboard indisponible */ }
  }

  return (
    <div className="text-center space-y-4">
      <div ref={box} className="inline-block p-3 bg-white border border-line rounded-2xl">
        <QRCodeCanvas value={value} size={180} level="M" includeMargin />
      </div>
      <p className="text-xs text-muted">Ce QR pointe vers la page du site : il reste valable même si la vidéo change de lien.</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-outline !px-2 text-sm" onClick={download}>
          <Download size={15} />Télécharger
        </button>
        <button type="button" className="btn btn-outline !px-2 text-sm" onClick={() => void copy()}>
          {copied ? <><Check size={15} />Copié</> : <><Copy size={15} />Copier le lien</>}
        </button>
      </div>
    </div>
  )
}

export function VideosList() {
  usePageMeta('Vidéos — FamousOutfits', {
    description: 'Démonstrations de coupe, prise de mesures et coulisses de l’atelier FamousOutfits.',
  })
  const [videos, setVideos] = useState<VideoItem[]>([])
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    fetchPublicVideos()
      .then((data) => { if (active) setVideos(data) })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Chargement impossible.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  if (!isSupabaseConfigured) return <SupabaseNotice title="Vidéos en attente de connexion" />

  return (
    <div className="py-6 sm:py-10 space-y-6 animate-fade-up">
      <div>
        <p className="chip bg-cream text-terracotta"><Play size={14} />Démonstrations</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold mt-3">Les coulisses de l’atelier</h1>
        <p className="text-muted text-sm mt-2 max-w-xl leading-relaxed">
          Ouvrez une vidéo pour la visionner, la partager ou télécharger son QR code.
        </p>
      </div>

      {error && <p className="card p-4 text-sm text-terracotta" role="alert">{error}</p>}

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => <div key={n} className="card h-72 animate-pulse bg-cream/60" />)}
        </div>
      ) : videos.length === 0 ? (
        <div className="card p-8 text-center">
          <Play className="mx-auto text-terracotta" size={32} />
          <h2 className="font-display text-2xl font-bold mt-3">Les vidéos arrivent bientôt</h2>
          <p className="text-sm text-muted mt-2">Les démonstrations publiées apparaîtront ici.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {videos.map((video) => {
            const safeUrl = safeExternalUrl(video.url)
            return (
              <article key={video.id} className="card image-zoom hover-lift group flex flex-col">
                <Link to={`/videos/${video.slug}`} className="block flex-1">
                  <div className="relative h-48 overflow-hidden bg-cream">
                    {video.coverUrl ? (
                      <img
                        src={video.coverUrl}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full surface-contrast opacity-95" />
                    )}
                    <span className="absolute inset-0 grid place-items-center bg-black/20">
                      <span className="w-14 h-14 rounded-full bg-surface/92 text-terracotta grid place-items-center shadow-lg group-hover:scale-110 transition-transform">
                        <Play size={23} fill="currentColor" />
                      </span>
                    </span>
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-terracotta">{videoProvider(video.url)}</p>
                    <h2 className="font-display text-2xl font-bold mt-2 leading-tight">{video.title}</h2>
                    {video.description && <p className="text-sm text-muted mt-2 line-clamp-2">{video.description}</p>}
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-terracotta mt-4">
                      Regarder & QR<ArrowRight size={15} />
                    </span>
                  </div>
                </Link>
                {safeUrl && (
                  <div className="flex items-center justify-between gap-2 min-h-11 px-5 border-t border-line text-xs font-semibold">
                    <Link to={`/videos/${video.slug}`} className="text-muted hover:text-terracotta inline-flex items-center gap-1.5 min-h-11">
                      <QrCode size={14} />QR code
                    </Link>
                    <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="text-terracotta inline-flex items-center gap-1.5 min-h-11">
                      <ExternalLink size={14} />Ouvrir sur {videoProvider(video.url)}
                    </a>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function VideoDetail() {
  const { slug = '' } = useParams()
  const { settings } = useSettings()
  const [video, setVideo] = useState<VideoItem | null>(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const playerRef = useRef<HTMLDivElement>(null)
  const [qrOpen, setQrOpen] = useState(false)
  const [shared, setShared] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)

  usePageMeta(video ? `${video.title} — FamousOutfits` : 'Vidéo — FamousOutfits', {
    description: video?.description || undefined,
  })

  useEffect(() => {
    if (!isSupabaseConfigured || !slug) return
    let active = true
    fetchPublicVideoBySlug(slug)
      .then((data) => { if (active) setVideo(data) })
      .catch(() => { if (active) setVideo(null) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [slug])

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  useEffect(() => {
    if (!qrOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setQrOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [qrOpen])

  if (!isSupabaseConfigured) return <SupabaseNotice />

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white grid place-items-center" role="status" aria-label="Chargement">
        <span className="w-9 h-9 rounded-full border-2 border-rose border-t-white animate-spin" />
      </div>
    )
  }

  if (!video) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-6 text-center">
        <div>
          <Play size={40} className="mx-auto text-rose" />
          <h1 className="font-display text-4xl font-bold mt-4">Vidéo introuvable</h1>
          <Link to="/videos" className="btn bg-white text-black mt-5">Retour aux vidéos</Link>
        </div>
      </div>
    )
  }

  const embed = getVideoEmbedUrl(video.url)
  const safeUrl = safeExternalUrl(video.url)
  const pageUrl = window.location.href

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: video.title, text: video.description, url: pageUrl })
        return
      } catch { /* annulation ou erreur */ }
    }
    try {
      await navigator.clipboard.writeText(pageUrl)
      setShared(true)
      setTimeout(() => setShared(false), 1800)
      return
    } catch { /* repli WhatsApp */ }
    window.open(waLink(settings.whatsapp, `${video.title} : ${pageUrl}`), '_blank', 'noopener,noreferrer')
  }

  const enterFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (playerRef.current?.requestFullscreen) await playerRef.current.requestFullscreen()
      else if (safeUrl) window.open(safeUrl, '_blank', 'noopener,noreferrer')
    } catch {
      if (safeUrl) window.open(safeUrl, '_blank', 'noopener,noreferrer')
    }
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <header className="min-h-16 bg-[#1C141B] px-3 sm:px-5 py-2 flex items-center gap-2 shrink-0 border-b border-white/10">
        <Link to="/videos" aria-label="Retour aux vidéos" className="w-11 h-11 grid place-items-center rounded-full hover:bg-white/10 shrink-0">
          <ArrowLeft size={20} />
        </Link>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-rose font-bold">{videoProvider(video.url)}</p>
          <h1 className="font-display text-xl sm:text-2xl font-semibold truncate">{video.title}</h1>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button type="button" onClick={() => void share()} aria-label="Partager la vidéo" className="w-11 h-11 grid place-items-center rounded-full hover:bg-white/10 cursor-pointer">
            {shared ? <Check size={18} /> : <Share2 size={18} />}
          </button>
          <button type="button" onClick={() => setQrOpen(true)} aria-label="Afficher le QR code" className="w-11 h-11 grid place-items-center rounded-full hover:bg-white/10 cursor-pointer">
            <QrCode size={18} />
          </button>
          {safeUrl && (
            <a href={safeUrl} target="_blank" rel="noopener noreferrer" aria-label={`Ouvrir sur ${videoProvider(video.url)}`} className="w-11 h-11 grid place-items-center rounded-full hover:bg-white/10">
              <ExternalLink size={18} />
            </a>
          )}
          <button type="button" onClick={() => void enterFullscreen()} aria-label={fullscreen ? 'Quitter le plein écran' : 'Passer en plein écran'} className="w-11 h-11 grid place-items-center rounded-full hover:bg-white/10 cursor-pointer">
            {fullscreen ? <X size={19} /> : <Maximize2 size={18} />}
          </button>
        </div>
      </header>

      <div ref={playerRef} className="relative flex-1 min-h-[340px] bg-black">
        {embed ? (
          <iframe
            key={embed}
            className="w-full h-full min-h-[340px]"
            src={embed}
            title={video.title}
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          <div className="min-h-[340px] h-full grid place-items-center p-6 text-center">
            <div>
              <span className="w-20 h-20 rounded-full bg-white/10 text-rose grid place-items-center mx-auto">
                <Play size={32} fill="currentColor" />
              </span>
              <h2 className="font-display text-3xl font-bold mt-5">{video.title}</h2>
              <p className="text-sm text-stone-300 mt-2 max-w-sm">
                Ce format ne peut pas être intégré ici. Ouvrez la vidéo sur {videoProvider(video.url)}.
              </p>
              {safeUrl && (
                <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="btn bg-white text-black mt-5">
                  Ouvrir la vidéo<ExternalLink size={16} />
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bandeau d'actions SOUS le lecteur pour ne jamais masquer les contrôles natifs */}
      <footer className="bg-[#1C141B] border-t border-white/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <p className="text-xs text-stone-300 max-w-xl leading-relaxed">{video.description}</p>
        <div className="flex flex-wrap gap-2 shrink-0">
          {safeUrl && (
            <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="btn bg-white text-black text-xs">
              Ouvrir sur {videoProvider(video.url)}<ExternalLink size={14} />
            </a>
          )}
          <a
            href={waLink(settings.whatsapp, `Bonjour ! Je découvre la vidéo ${video.title} : ${pageUrl}`)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-wa text-xs"
          >
            <Share2 size={14} />WhatsApp
          </a>
        </div>
      </footer>

      {qrOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-xs grid place-items-center p-4"
          onClick={() => setQrOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="QR code de la vidéo"
        >
          <div
            className="bg-ivory text-ink rounded-3xl p-5 w-full max-w-sm relative animate-fade-up"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="absolute top-3 right-3 w-11 h-11 grid place-items-center rounded-full hover:bg-cream cursor-pointer"
              aria-label="Fermer le QR code"
              onClick={() => setQrOpen(false)}
            >
              <X size={19} />
            </button>
            <h2 className="font-display text-3xl font-bold mb-4 pr-10">Partager la vidéo</h2>
            <QrCard value={pageUrl} title={video.slug} />
          </div>
        </div>
      )}
    </div>
  )
}
