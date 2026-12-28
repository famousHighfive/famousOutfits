import { ArrowLeft, Calendar, ChevronLeft, ChevronRight, Heart, Play, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ImageLightbox from '../components/ImageLightbox'
import SupabaseNotice from '../components/SupabaseNotice'
import { formatLocalDate } from '../lib/format'
import { usePageMeta } from '../lib/meta'
import { fetchPublicCreationById, fetchPublicCreations, type Creation, type CreationPhoto } from '../lib/store'
import { isSupabaseConfigured } from '../lib/supabase'
import { getVideoEmbedUrl, isDirectVideoUrl } from '../lib/video'
import { safeExternalUrl } from '../theme'

function InstaCarousel({
  photos,
  onZoom,
  heightClass = 'h-72',
}: {
  photos: CreationPhoto[]
  onZoom?: (index: number) => void
  heightClass?: string
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)

  const goTo = (index: number) => {
    const clamped = Math.max(0, Math.min(photos.length - 1, index))
    setActive(clamped)
    if (scroller.current) {
      scroller.current.scrollTo({ left: clamped * scroller.current.clientWidth, behavior: 'smooth' })
    }
  }

  const onScroll = () => {
    if (!scroller.current || scroller.current.clientWidth === 0) return
    const next = Math.round(scroller.current.scrollLeft / scroller.current.clientWidth)
    if (next !== active) setActive(next)
  }

  if (photos.length === 0) {
    return (
      <div className={`${heightClass} bg-cream grid place-items-center text-muted`}>
        <Sparkles size={28} />
      </div>
    )
  }

  return (
    <div className="relative bg-cream overflow-hidden group">
      <div
        ref={scroller}
        onScroll={onScroll}
        className="flex overflow-x-auto no-scrollbar snap-carousel"
      >
        {photos.map((photo, index) => (
          <div key={index} className={`snap-slide relative ${heightClass}`}>
            <img
              src={photo.url}
              alt={photo.label || `Photo ${index + 1}`}
              loading="lazy"
              decoding="async"
              onClick={() => onZoom?.(index)}
              className={`w-full h-full object-cover ${onZoom ? 'cursor-zoom-in' : ''}`}
            />
            {photo.label && (
              <span className="absolute top-3 left-3 chip bg-black/65 text-white backdrop-blur-xs">
                {photo.label}
              </span>
            )}
          </div>
        ))}
      </div>

      {photos.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); goTo(active - 1) }}
            disabled={active === 0}
            aria-label="Photo précédente"
            className="hidden sm:grid absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/45 text-white place-items-center opacity-0 group-hover:opacity-100 transition disabled:opacity-0 cursor-pointer"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); goTo(active + 1) }}
            disabled={active === photos.length - 1}
            aria-label="Photo suivante"
            className="hidden sm:grid absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/45 text-white place-items-center opacity-0 group-hover:opacity-100 transition disabled:opacity-0 cursor-pointer"
          >
            <ChevronRight size={18} />
          </button>
          <div className="absolute bottom-3 inset-x-0 flex justify-center gap-1.5 pointer-events-none">
            {photos.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all ${idx === active ? 'w-5 bg-white' : 'w-1.5 bg-white/55'}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function VideoCardPreview({ videoUrl, title }: { videoUrl: string; title: string }) {
  const safeVideo = safeExternalUrl(videoUrl)
  const isDirect = safeVideo ? isDirectVideoUrl(safeVideo) : false

  if (!safeVideo) {
    return (
      <div className="h-72 bg-cream grid place-items-center text-muted">
        <Sparkles size={28} />
      </div>
    )
  }

  return (
    <div className="relative h-72 bg-[#1a131c] overflow-hidden group">
      {isDirect ? (
        <video
          src={`${safeVideo}#t=0.1`}
          muted
          playsInline
          preload="metadata"
          aria-label={`Aperçu vidéo : ${title}`}
          className="w-full h-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-[#2a1826] via-[#1f1420] to-[#3d1c32] grid place-items-center">
          <span className="text-[11px] font-bold uppercase tracking-widest text-white/60 mt-20">
            Lire la vidéo
          </span>
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/15 to-transparent grid place-items-center pointer-events-none">
        <span className="w-14 h-14 rounded-full bg-white/90 text-[#1f1921] grid place-items-center shadow-lg transition group-hover:scale-110">
          <Play size={22} fill="currentColor" className="ml-0.5" />
        </span>
      </div>
      <span className="absolute top-3 left-3 chip bg-black/65 text-white backdrop-blur-xs pointer-events-none">
        <Play size={10} fill="currentColor" />Vidéo
      </span>
    </div>
  )
}

export function RealisationsList() {
  usePageMeta('Réalisations — FamousOutfits', {
    description: 'Les modèles cousus pour mes clientes, glissez pour voir les photos et inspirations.',
  })
  const [creations, setCreations] = useState<Creation[]>([])
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    fetchPublicCreations()
      .then((data) => { if (active) setCreations(data) })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Chargement impossible.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  if (!isSupabaseConfigured) return <SupabaseNotice title="Réalisations en attente de connexion" />

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6 animate-fade-up">
      <div>
        <p className="chip bg-cream text-terracotta"><Sparkles size={14} />Fait pour mes clientes</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold mt-3">Mes réalisations</h1>
        <p className="text-muted text-sm mt-2 max-w-xl leading-relaxed">
          Ce sont les modèles faits sur mesure pour mes clientes. Glissez vers le côté sur chaque carte pour découvrir plusieurs vues et parfois le modèle d’inspiration.
        </p>
      </div>

      {error && <p className="card p-4 text-sm text-terracotta" role="alert">{error}</p>}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => <div key={n} className="card h-80 animate-pulse bg-cream/60" />)}
        </div>
      ) : creations.length === 0 ? (
        <div className="card p-8 text-center">
          <Sparkles className="mx-auto text-terracotta" size={34} strokeWidth={1.5} />
          <h2 className="font-display text-3xl font-bold mt-3">Les réalisations arrivent bientôt</h2>
          <p className="text-sm text-muted mt-2">Les modèles cousus pour nos clientes apparaîtront ici.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {creations.map((creation) => {
            const videoOnly = creation.photos.length === 0 && Boolean(creation.videoUrl)
            return (
            <article key={creation.id} className="card hover-lift flex flex-col">
              {videoOnly ? (
                <Link to={`/realisations/${creation.id}`} className="block">
                  <VideoCardPreview videoUrl={creation.videoUrl} title={creation.title} />
                </Link>
              ) : (
                <InstaCarousel photos={creation.photos} heightClass="h-72" />
              )}
              <Link to={`/realisations/${creation.id}`} className="p-4 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-2xl font-bold leading-tight">{creation.title}</h2>
                  {creation.videoUrl && (
                    <span className="chip bg-cream text-terracotta shrink-0">
                      <Play size={11} fill="currentColor" />Vidéo
                    </span>
                  )}
                </div>
                {creation.clientName && (
                  <p className="text-xs font-semibold text-terracotta mt-1">Pour {creation.clientName}</p>
                )}
                {creation.fabric && <p className="text-xs text-muted mt-1">{creation.fabric}</p>}
                {creation.clientPromo && (
                  <p className="text-xs text-ink/85 bg-cream rounded-xl p-2.5 mt-2.5 line-clamp-2">
                    {creation.clientPromo}
                  </p>
                )}
                <p className="text-xs text-muted mt-auto pt-3 flex items-center gap-1.5">
                  <Calendar size={13} />
                  {formatLocalDate(creation.date)}
                </p>
              </Link>
            </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function RealisationDetail() {
  const { id = '' } = useParams()
  const [creation, setCreation] = useState<Creation | null>(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  usePageMeta(creation ? `${creation.title} — FamousOutfits` : 'Réalisation — FamousOutfits')

  useEffect(() => {
    if (!isSupabaseConfigured || !id) return
    let active = true
    fetchPublicCreationById(id)
      .then((data) => { if (active) setCreation(data) })
      .catch(() => { if (active) setCreation(null) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [id])

  if (!isSupabaseConfigured) return <SupabaseNotice />
  if (loading) {
    return (
      <div className="min-h-[50vh] grid place-items-center" role="status" aria-label="Chargement">
        <span className="w-9 h-9 rounded-full border-2 border-rose border-t-terracotta animate-spin" />
      </div>
    )
  }
  if (!creation) {
    return (
      <div className="py-16 text-center space-y-4">
        <p className="text-muted">Réalisation introuvable ou masquée.</p>
        <Link className="btn btn-outline" to="/realisations">Retour</Link>
      </div>
    )
  }

  const safeVideo = safeExternalUrl(creation.videoUrl)
  const isDirect = safeVideo ? isDirectVideoUrl(safeVideo) : false
  const embedVideo = safeVideo && !isDirect ? getVideoEmbedUrl(safeVideo) : null
  const videoHero = creation.photos.length === 0 && Boolean(safeVideo)

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 animate-fade-up">
      <Link to="/realisations" className="text-terracotta font-semibold text-sm inline-flex items-center gap-1.5 min-h-11">
        <ArrowLeft size={15} />
        Toutes les réalisations
      </Link>

      {videoHero && safeVideo ? (
        <div className="rounded-[28px] overflow-hidden bg-black border border-line shadow-lg">
          {isDirect ? (
            <video
              src={safeVideo}
              controls
              playsInline
              preload="metadata"
              className="w-full max-h-[75vh] object-contain mx-auto"
            />
          ) : embedVideo ? (
            <iframe
              src={embedVideo}
              title={creation.title}
              className="w-full h-[420px] sm:h-[520px]"
              allowFullScreen
            />
          ) : (
            <div className="p-10 text-center text-white space-y-3">
              <Play size={34} className="mx-auto text-rose" />
              <p className="text-sm text-white/80">Cliquez ci-dessous pour regarder la vidéo.</p>
              <a href={safeVideo} target="_blank" rel="noopener noreferrer" className="btn bg-white text-[#1f1921]">
                Voir la vidéo
              </a>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-[28px] overflow-hidden border border-line">
          <InstaCarousel
            photos={creation.photos}
            heightClass="h-[400px] sm:h-[520px]"
            onZoom={(index) => setLightboxIndex(index)}
          />
        </div>
      )}

      {creation.photos.length > 1 && (
        <p className="text-xs text-muted text-center">Glissez vers le côté pour voir les autres vues · cliquez pour zoomer</p>
      )}

      <div className="space-y-4">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold">{creation.title}</h1>
          {creation.clientName && <p className="text-sm text-terracotta font-semibold mt-2">Pour {creation.clientName}</p>}
        </div>

        <dl className="space-y-2.5 text-sm">
          {creation.fabric && (
            <div className="flex gap-3">
              <dt className="font-semibold w-24 shrink-0">Tissu</dt>
              <dd className="text-muted">{creation.fabric}</dd>
            </div>
          )}
          <div className="flex gap-3">
            <dt className="font-semibold w-24 shrink-0">Date</dt>
            <dd className="text-muted">{formatLocalDate(creation.date)}</dd>
          </div>
          {creation.description && (
            <div className="flex gap-3">
              <dt className="font-semibold w-24 shrink-0">Détails</dt>
              <dd className="text-muted leading-relaxed whitespace-pre-wrap">{creation.description}</dd>
            </div>
          )}
        </dl>

        {creation.clientPromo && (
          <div className="card p-5 bg-cream border-0 space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-terracotta flex items-center gap-1.5">
              <Sparkles size={13} />À propos de l’activité de la cliente
            </p>
            <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap">{creation.clientPromo}</p>
          </div>
        )}

        {creation.clientNote && (
          <div className="card p-5 border-line space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-terracotta flex items-center gap-1.5">
              <Heart size={13} className="fill-terracotta" />Un petit mot de Mechide
            </p>
            <p className="text-sm text-muted italic leading-relaxed whitespace-pre-wrap">{creation.clientNote}</p>
          </div>
        )}

        {!videoHero && safeVideo && (
          <div className="space-y-2 pt-2">
            <h2 className="font-display text-2xl font-bold">Vidéo du modèle</h2>
            <div className="rounded-3xl overflow-hidden bg-black border border-line">
              {isDirect ? (
                <video src={safeVideo} controls playsInline preload="metadata" className="w-full max-h-[460px] object-contain" />
              ) : embedVideo ? (
                <iframe src={embedVideo} title={creation.title} className="w-full h-[380px]" allowFullScreen />
              ) : (
                <div className="p-6 text-center text-white">
                  <a href={safeVideo} target="_blank" rel="noopener noreferrer" className="btn bg-white text-black">
                    Voir la vidéo
                  </a>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {lightboxIndex !== null && (
        <ImageLightbox
          images={creation.photos.map((p) => ({
            src: p.url,
            caption: p.label,
          }))}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </div>
  )
}
