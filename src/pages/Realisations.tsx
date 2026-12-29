import { ArrowLeft, ChevronLeft, ChevronRight, Heart, Play, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ContactModal from '../components/ContactModal'
import ImageLightbox from '../components/ImageLightbox'
import { useSettings } from '../components/SettingsContext'
import SupabaseNotice from '../components/SupabaseNotice'
import VideoCover from '../components/VideoCover'
import { formatLocalDate } from '../lib/format'
import { usePageMeta } from '../lib/meta'
import { fetchPublicCreationById, fetchPublicCreations, type Creation, type CreationPhoto } from '../lib/store'
import { isSupabaseConfigured } from '../lib/supabase'
import { getVideoEmbedUrl, isDirectVideoUrl } from '../lib/video'
import { safeExternalUrl, waLink } from '../theme'

/** Format des visuels : larges sur mobile, en portrait dès que les cartes se mettent côte à côte. */
const CARD_RATIO = 'aspect-[6/5] sm:aspect-[4/5]'
const DETAIL_RATIO = 'aspect-[4/5] max-h-[80vh]'

/** 6 se divise par 1, 2 et 3 colonnes : la dernière rangée est toujours pleine avant « Voir plus ». */
const PAGE_SIZE = 6
let lastVisible = PAGE_SIZE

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

export function RealisationsList() {
  usePageMeta('Réalisations — FamousOutfits', {
    description: 'Les modèles cousus pour mes clientes, glissez pour voir les photos et inspirations.',
  })
  const [creations, setCreations] = useState<Creation[]>([])
  const [visible, setVisible] = useState(lastVisible)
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

  // Mémoriser le nombre affiché pour le retrouver en revenant d'une réalisation
  useEffect(() => {
    lastVisible = visible
  }, [visible])

  if (!isSupabaseConfigured) return <SupabaseNotice title="Réalisations en attente de connexion" />

  const shown = creations.slice(0, visible)
  const remaining = creations.length - shown.length

  return (
    <div className="page-wrap py-8 sm:py-10 space-y-6 animate-fade-up">
      <div>
        <h1 className="font-display text-4xl sm:text-5xl font-medium">Mes réalisations</h1>
        <p className="text-muted text-[15px] mt-2">Des modèles faits sur mesure pour mes clientes.</p>
      </div>

      {error && <p className="card p-4 text-sm text-terracotta" role="alert">{error}</p>}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9">
          {[1, 2, 3].map((n) => <div key={n} className={`${CARD_RATIO} rounded-xl animate-pulse bg-cream`} />)}
        </div>
      ) : creations.length === 0 ? (
        <div className="card p-8 text-center">
          <Sparkles className="mx-auto text-terracotta" size={34} strokeWidth={1.5} />
          <h2 className="font-display text-3xl font-bold mt-3">Les réalisations arrivent bientôt</h2>
          <p className="text-sm text-muted mt-2">Les modèles cousus pour nos clientes apparaîtront ici.</p>
        </div>
      ) : (
        <>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9">
          {shown.map((creation) => {
            const href = `/realisations/${creation.id}`
            const hasPhotos = creation.photos.length > 0
            const safeVideo = safeExternalUrl(creation.videoUrl)
            const details = [
              creation.clientName && `Pour ${creation.clientName}`,
              creation.fabric,
              formatLocalDate(creation.date),
            ].filter(Boolean).join(' · ')
            return (
              <article key={creation.id} className="group/card">
                {/* La photo sert de couverture dès qu'il y en a une, sinon la première image de la vidéo */}
                <Link to={href} tabIndex={-1} aria-label={creation.title} className="group relative block rounded-xl overflow-hidden">
                  {!hasPhotos && safeVideo ? (
                    <VideoCover src={isDirectVideoUrl(safeVideo) ? safeVideo : null} ratioClass={CARD_RATIO} buttonClass="w-14 h-14" />
                  ) : (
                    <InstaCarousel photos={creation.photos} heightClass={CARD_RATIO} />
                  )}
                  {hasPhotos && safeVideo && (
                    <span className="absolute top-3 right-3 chip bg-black/65 text-white pointer-events-none">
                      <Play size={11} fill="currentColor" />Vidéo
                    </span>
                  )}
                </Link>
                <Link to={href} className="block pt-3">
                  <h2 className="font-display text-2xl font-semibold leading-tight group-hover/card:text-terracotta transition-colors">
                    {creation.title}
                  </h2>
                  <p className="text-sm text-muted mt-1">{details}</p>
                </Link>
              </article>
            )
          })}
        </div>

        {remaining > 0 && (
          <div className="flex justify-center pt-4">
            <button
              type="button"
              onClick={() => setVisible((count) => count + PAGE_SIZE)}
              className="btn btn-outline !bg-transparent !border-ink text-sm w-full sm:w-auto"
            >
              Voir plus de réalisations ({remaining})
            </button>
          </div>
        )}
        </>
      )}
    </div>
  )
}

export function RealisationDetail() {
  const { id = '' } = useParams()
  const { settings } = useSettings()
  const [contactOpen, setContactOpen] = useState(false)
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
  const hasPhotos = creation.photos.length > 0
  const hasWhatsapp = settings.whatsapp.replace(/[^0-9]/g, '').length > 0
  const rows = [
    creation.fabric && { label: 'Tissu', value: creation.fabric },
    { label: 'Date', value: formatLocalDate(creation.date) },
    creation.description && { label: 'Détails', value: creation.description },
  ].filter(Boolean) as Array<{ label: string; value: string }>

  return (
    <div className="page-wrap py-4 sm:py-8 animate-fade-up">
      <div className="max-w-6xl mx-auto">
      <Link to="/realisations" className="text-terracotta font-semibold text-sm inline-flex items-center gap-1.5 min-h-11">
        <ArrowLeft size={15} />
        Toutes les réalisations
      </Link>

      <div className="grid md:grid-cols-[minmax(0,0.53fr)_minmax(0,0.47fr)] items-start gap-6 md:gap-12 mt-2">
      {/* Photos d'abord, puis la vidéo : on affiche ce qui a été ajouté */}
      <div className="space-y-4">
        {(hasPhotos || !safeVideo) && (
          <div className="rounded-2xl overflow-hidden">
            <InstaCarousel
              photos={creation.photos}
              heightClass={DETAIL_RATIO}
              onZoom={(index) => setLightboxIndex(index)}
            />
          </div>
        )}

        {creation.photos.length > 1 && (
          <p className="text-xs text-muted text-center">Glissez vers le côté pour voir les autres vues · cliquez pour zoomer</p>
        )}

        {hasPhotos && safeVideo && <h2 className="font-display text-2xl font-semibold pt-2">Vidéo du modèle</h2>}

        {safeVideo && (
          <div className={`rounded-2xl overflow-hidden bg-black w-full ${DETAIL_RATIO}`}>
            {isDirect ? (
              <video src={`${safeVideo}#t=0.1`} controls playsInline preload="metadata" className="w-full h-full object-contain" />
            ) : embedVideo ? (
              <iframe src={embedVideo} title={creation.title} className="w-full h-full" allowFullScreen />
            ) : (
              <div className="w-full h-full p-8 grid place-content-center justify-items-center text-center text-white gap-3">
                <Play size={34} className="text-rose" />
                <p className="text-sm text-white/80">Cliquez ci-dessous pour regarder la vidéo.</p>
                <a href={safeVideo} target="_blank" rel="noopener noreferrer" className="btn btn-on-contrast">
                  Voir la vidéo
                </a>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="space-y-6">
        <div>
          <h1 className="font-display text-4xl md:text-5xl font-medium leading-[1.08]">{creation.title}</h1>
          {creation.clientName && <p className="text-[15px] text-terracotta font-bold mt-2">Pour {creation.clientName}</p>}
        </div>

        <dl className="text-[15px]">
          {rows.map((row) => (
            <div key={row.label} className="flex gap-3 py-3 border-b border-line">
              <dt className="font-bold w-24 shrink-0">{row.label}</dt>
              <dd className="text-muted leading-relaxed whitespace-pre-wrap min-w-0 break-words">{row.value}</dd>
            </div>
          ))}
        </dl>

        {hasWhatsapp ? (
          <a
            className="btn btn-primary w-full text-sm"
            href={waLink(settings.whatsapp, `Bonjour Mechide ! Je veux un modèle comme celui-ci : ${creation.title}\n${window.location.href}`)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Je veux un modèle comme celui-ci
          </a>
        ) : (
          <button type="button" onClick={() => setContactOpen(true)} className="btn btn-primary w-full text-sm">
            Je veux un modèle comme celui-ci
          </button>
        )}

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

      </div>
      </div>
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
      {contactOpen && <ContactModal onClose={() => setContactOpen(false)} />}
    </div>
  )
}
