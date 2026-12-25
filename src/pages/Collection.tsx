import { ArrowLeft, ExternalLink, MessageCircle, Play, Shirt } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useSettings } from '../components/SettingsContext'
import SupabaseNotice from '../components/SupabaseNotice'
import { formatPrice } from '../lib/format'
import { usePageMeta } from '../lib/meta'
import { fetchPublicOutfitById, fetchPublicOutfits, type Outfit } from '../lib/store'
import { isSupabaseConfigured } from '../lib/supabase'
import { getVideoEmbedUrl, isDirectVideoUrl, videoProvider } from '../lib/video'
import { safeExternalUrl, waLink } from '../theme'

export default function Collection() {
  usePageMeta('Collection — FamousOutfits', {
    description: 'Découvrez la collection de tenues et variantes de tissu confectionnées par l’atelier FamousOutfits.',
  })
  const [outfits, setOutfits] = useState<Outfit[]>([])
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    fetchPublicOutfits()
      .then((data) => { if (active) setOutfits(data) })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Chargement impossible.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  if (!isSupabaseConfigured) return <SupabaseNotice title="Collection en attente de connexion" />

  return (
    <div className="py-6 sm:py-10 space-y-6 animate-fade-up">
      <div>
        <p className="chip bg-cream text-terracotta">Collection · pièces de l’atelier</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold mt-3">La collection</h1>
        <p className="text-muted text-sm mt-2 max-w-xl">
          Des pièces confectionnées par l’atelier, disponibles en plusieurs tissus ou motifs.
        </p>
      </div>

      {error && <p className="card p-4 text-sm text-terracotta" role="alert">{error}</p>}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="card h-80 animate-pulse bg-cream/60" />
          ))}
        </div>
      ) : outfits.length === 0 ? (
        <div className="card p-8 text-center">
          <Shirt className="mx-auto text-terracotta" size={36} strokeWidth={1.5} />
          <h2 className="font-display text-2xl font-bold mt-3">La collection arrive bientôt</h2>
          <p className="text-sm text-muted mt-2">Les tenues publiées par l’atelier apparaîtront ici.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {outfits.map((outfit) => {
            const cover = outfit.coverPhoto || outfit.variants[0]?.photo
            return (
              <Link key={outfit.id} to={`/collection/${outfit.id}`} className="card image-zoom hover-lift group">
                <div className="relative h-64 bg-cream overflow-hidden">
                  {cover ? (
                    <img
                      src={cover}
                      alt={outfit.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full grid place-items-center text-muted"><Shirt size={36} /></div>
                  )}
                  <span className="absolute top-3 left-3 chip bg-surface/92 text-ink">{outfit.category}</span>
                  {outfit.videoUrl && (
                    <span className="absolute top-3 right-3 chip bg-black/70 text-white">
                      <Play size={11} fill="currentColor" />Vidéo
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <h2 className="font-display font-bold text-2xl leading-tight">{outfit.name}</h2>
                  {outfit.description && <p className="text-xs text-muted mt-1 line-clamp-2">{outfit.description}</p>}
                  <p className="text-terracotta font-bold text-sm mt-2">{formatPrice(outfit.price, outfit.currency)}</p>
                  <p className="text-xs text-muted mt-1">Tailles : {outfit.sizes.join(', ') || 'à confirmer'}</p>
                  {outfit.variants.length > 0 && (
                    <div className="flex gap-1.5 mt-3" aria-label={`${outfit.variants.length} variantes de tissu`}>
                      {outfit.variants.slice(0, 4).map((variant) => (
                        <img
                          key={variant.id}
                          src={variant.photo}
                          alt={variant.name}
                          title={variant.name}
                          loading="lazy"
                          decoding="async"
                          className="w-8 h-8 rounded-md object-cover border border-line"
                        />
                      ))}
                      {outfit.variants.length > 4 && (
                        <span className="text-xs text-muted self-center">+{outfit.variants.length - 4}</span>
                      )}
                    </div>
                  )}
                  <span className="text-terracotta font-semibold text-xs mt-3 inline-block">Voir la tenue →</span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function OutfitDetail() {
  const { id = '' } = useParams()
  return <OutfitDetailContent key={id} outfitId={id} />
}

function OutfitDetailContent({ outfitId }: { outfitId: string }) {
  const { settings } = useSettings()
  const [outfit, setOutfit] = useState<Outfit | null>(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [variantId, setVariantId] = useState('')
  const [size, setSize] = useState('')
  const [showVideo, setShowVideo] = useState(false)

  usePageMeta(outfit ? `${outfit.name} — FamousOutfits` : 'Tenue — FamousOutfits', {
    description: outfit?.description || undefined,
  })

  useEffect(() => {
    if (!isSupabaseConfigured || !outfitId) return
    let active = true
    fetchPublicOutfitById(outfitId)
      .then((data) => {
        if (!active) return
        setOutfit(data)
        if (data) {
          setVariantId(data.variants[0]?.id ?? '')
          setSize(data.sizes[0] ?? '')
        }
      })
      .catch(() => { if (active) setOutfit(null) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [outfitId])

  if (!isSupabaseConfigured) return <SupabaseNotice />

  if (loading) {
    return (
      <div className="min-h-[50vh] grid place-items-center" role="status" aria-label="Chargement">
        <span className="w-9 h-9 rounded-full border-2 border-rose border-t-terracotta animate-spin" />
      </div>
    )
  }

  if (!outfit) {
    return (
      <div className="py-16 text-center space-y-4">
        <p className="text-muted">Tenue introuvable ou masquée.</p>
        <Link className="btn btn-outline" to="/collection">Retour à la collection</Link>
      </div>
    )
  }

  const selectedVariant = outfit.variants.find((v) => v.id === variantId) ?? outfit.variants[0]
  const image = selectedVariant?.photo || outfit.coverPhoto
  const safeVideo = safeExternalUrl(outfit.videoUrl)
  const isDirect = safeVideo ? isDirectVideoUrl(safeVideo) : false
  const embedVideo = safeVideo && !isDirect ? getVideoEmbedUrl(safeVideo) : null
  const message = `Bonjour FamousOutfits ! Je veux « ${outfit.name} »${selectedVariant ? ` en ${selectedVariant.name}` : ''}${size ? `, taille ${size}` : ''}${outfit.price !== null ? ` (${formatPrice(outfit.price, outfit.currency)})` : ''}.`

  return (
    <div className="py-6 sm:py-10 max-w-4xl mx-auto space-y-6 animate-fade-up">
      <Link to="/collection" className="text-terracotta font-semibold text-sm inline-flex items-center gap-1.5 min-h-11">
        <ArrowLeft size={15} />
        Toute la collection
      </Link>

      <div className="grid md:grid-cols-2 gap-6 items-start">
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-3xl bg-cream">
            {showVideo && safeVideo ? (
              isDirect ? (
                <video
                  src={safeVideo}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full h-[420px] sm:h-[480px] object-contain bg-black"
                />
              ) : embedVideo ? (
                <iframe
                  src={embedVideo}
                  title={`Vidéo — ${outfit.name}`}
                  className="w-full h-[420px] sm:h-[480px] bg-black"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              ) : (
                <div className="w-full h-[420px] grid place-items-center p-6 text-center bg-black text-white">
                  <div className="space-y-3">
                    <Play size={36} className="mx-auto text-rose" />
                    <p className="text-sm text-stone-300">Ouvrir la vidéo sur {videoProvider(safeVideo)}</p>
                    <a href={safeVideo} target="_blank" rel="noopener noreferrer" className="btn bg-white text-black">
                      Ouvrir<ExternalLink size={15} />
                    </a>
                  </div>
                </div>
              )
            ) : image ? (
              <img
                src={image}
                alt={`${outfit.name}${selectedVariant ? ` — ${selectedVariant.name}` : ''}`}
                decoding="async"
                className="w-full h-[420px] sm:h-[480px] object-cover"
              />
            ) : (
              <div className="w-full h-[420px] grid place-items-center text-muted"><Shirt size={48} /></div>
            )}
            <span className="absolute top-4 left-4 chip bg-surface/92 text-ink pointer-events-none">{outfit.category}</span>
          </div>

          {safeVideo && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowVideo(false)}
                className={`btn flex-1 text-xs ${!showVideo ? 'btn-primary' : 'btn-outline'}`}
              >
                Photo
              </button>
              <button
                type="button"
                onClick={() => setShowVideo(true)}
                className={`btn flex-1 text-xs ${showVideo ? 'btn-primary' : 'btn-outline'}`}
              >
                <Play size={14} fill="currentColor" />Vidéo
              </button>
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <h1 className="font-display text-4xl font-bold leading-tight">{outfit.name}</h1>
            {outfit.description && <p className="text-muted mt-3 leading-relaxed text-sm">{outfit.description}</p>}
            <p className="text-terracotta font-display text-3xl font-bold mt-4">{formatPrice(outfit.price, outfit.currency)}</p>
          </div>

          {outfit.sizes.length > 0 && (
            <section>
              <h2 className="font-semibold text-sm mb-2">Tailles disponibles</h2>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Tailles disponibles">
                {outfit.sizes.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setSize(item)}
                    aria-pressed={size === item}
                    className={`min-h-11 px-4 rounded-full border-2 font-semibold text-sm cursor-pointer transition ${
                      size === item
                        ? 'chat-bubble-user border-terracotta bg-terracotta text-white'
                        : 'border-line bg-surface text-ink hover:border-terracotta'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </section>
          )}

          {outfit.variants.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-bold">Tissu / motif</h2>
              <div className="grid grid-cols-3 gap-2.5 mt-3" role="group" aria-label="Variantes de tissu ou de motif">
                {outfit.variants.map((variant) => (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => { setVariantId(variant.id); setShowVideo(false) }}
                    aria-pressed={selectedVariant?.id === variant.id && !showVideo}
                    className={`text-left rounded-2xl p-1.5 border-2 transition cursor-pointer ${
                      selectedVariant?.id === variant.id && !showVideo ? 'border-terracotta bg-cream' : 'border-transparent hover:border-line'
                    }`}
                  >
                    <img
                      src={variant.photo}
                      alt={variant.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full aspect-square object-cover rounded-xl"
                    />
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold leading-tight mt-1.5 px-0.5">
                      {variant.hex && (
                        <span className="w-2.5 h-2.5 rounded-full border border-line shrink-0" style={{ background: variant.hex }} />
                      )}
                      <span className="truncate">{variant.name}</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <a
            className="btn btn-wa w-full"
            href={waLink(settings.whatsapp, message)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={17} />
            Je veux celle-ci
          </a>
          <p className="text-xs text-muted text-center">
            La commande se finalise sur WhatsApp. Aucun paiement ni panier en ligne.
          </p>
        </div>
      </div>
    </div>
  )
}
