import { ArrowLeft, Check, ExternalLink, Eye, MessageCircle, Play, Shirt, ShoppingBag, X, ZoomIn } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useCart } from '../components/CartContext'
import ContactModal from '../components/ContactModal'
import ImageLightbox from '../components/ImageLightbox'
import ModalPortal from '../components/ModalPortal'
import { useSettings } from '../components/SettingsContext'
import SupabaseNotice from '../components/SupabaseNotice'
import { formatPrice } from '../lib/format'
import { usePageMeta } from '../lib/meta'
import { fetchPublicOutfitById, fetchPublicOutfits, type Outfit } from '../lib/store'
import { isSupabaseConfigured } from '../lib/supabase'
import { getVideoEmbedUrl, isDirectVideoUrl, videoProvider } from '../lib/video'
import { safeExternalUrl, waLink } from '../theme'

function QuickPreviewModal({ outfit, onClose }: { outfit: Outfit; onClose: () => void }) {
  const { addItem, openCart } = useCart()
  const [variantId, setVariantId] = useState(outfit.variants[0]?.id ?? '')
  const [size, setSize] = useState(outfit.sizes[0] ?? '')
  const [added, setAdded] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const selected = outfit.variants.find((v) => v.id === variantId) ?? outfit.variants[0]
  const photo = selected?.photo || outfit.coverPhoto

  const handleAdd = () => {
    addItem({
      outfitId: outfit.id,
      reference: outfit.reference,
      name: outfit.name,
      description: outfit.description,
      variantName: selected?.name ?? '',
      photo,
      size,
      unitPrice: outfit.price,
      currency: outfit.currency,
    })
    setAdded(true)
    window.setTimeout(() => {
      onClose()
      openCart()
    }, 350)
  }

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[110] h-dvh w-screen bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label={`Aperçu de ${outfit.name}`}
      >
        <div
          className="w-full max-w-2xl max-h-[90dvh] bg-ivory border border-line rounded-[28px] overflow-y-auto shadow-2xl grid sm:grid-cols-2 animate-fade-up"
          onClick={(e) => e.stopPropagation()}
        >
        <div className="relative bg-cream min-h-[260px]">
          {photo && <img src={photo} alt={outfit.name} className="w-full h-full object-cover" />}
          <span className="absolute top-3 left-3 chip bg-surface/92 text-ink">{outfit.category}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="sm:hidden absolute top-3 right-3 w-10 h-10 rounded-full bg-surface/92 text-ink grid place-items-center cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-terracotta">Réf. {outfit.reference}</span>
              <h2 className="font-display text-3xl font-bold leading-tight mt-0.5">{outfit.name}</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="hidden sm:grid w-10 h-10 rounded-full hover:bg-cream place-items-center cursor-pointer shrink-0"
            >
              <X size={18} />
            </button>
          </div>

          <p className="text-terracotta font-display text-2xl font-bold">{formatPrice(outfit.price, outfit.currency)}</p>
          {outfit.description && <p className="text-xs text-muted leading-relaxed line-clamp-3">{outfit.description}</p>}

          {outfit.variants.length > 0 && (
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {outfit.variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVariantId(v.id)}
                  className={`shrink-0 flex items-center gap-1.5 pr-2.5 pl-1 py-1 rounded-full border text-[11px] font-semibold cursor-pointer ${
                    selected?.id === v.id ? 'border-terracotta bg-cream text-terracotta' : 'border-line bg-surface'
                  }`}
                >
                  <img src={v.photo} alt="" className="w-6 h-6 rounded-full object-cover" />
                  {v.name}
                </button>
              ))}
            </div>
          )}

          {outfit.sizes.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {outfit.sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  className={`min-h-9 px-3 rounded-full border text-xs font-bold cursor-pointer ${
                    size === s ? 'chat-bubble-user border-terracotta bg-terracotta text-white' : 'border-line bg-surface text-ink'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          <div className="mt-auto space-y-2 pt-2">
            <button type="button" onClick={handleAdd} className="btn btn-primary w-full text-sm">
              {added ? <><Check size={16} />Ajouté !</> : <><ShoppingBag size={16} />Ajouter au panier</>}
            </button>
            <Link to={`/collection/${outfit.id}`} onClick={onClose} className="btn btn-outline w-full text-xs">
              Voir tous les détails & zoom
            </Link>
          </div>
        </div>
      </div>
    </div>
    </ModalPortal>
  )
}

/** Ouvre WhatsApp avec un message prêt, ou la fenêtre de contact si aucun numéro n'est renseigné. */
function CustomRequestAction({ label, className, onContact }: { label: string; className: string; onContact: () => void }) {
  const { settings } = useSettings()
  const hasWhatsapp = settings.whatsapp.replace(/[^0-9]/g, '').length > 0

  if (!hasWhatsapp) return <button type="button" onClick={onContact} className={className}>{label}</button>
  return (
    <a
      className={className}
      href={waLink(settings.whatsapp, 'Bonjour Mechide ! J’ai un modèle en tête et je souhaite une confection sur mesure. Je vous envoie mon inspiration et mon tissu.')}
      target="_blank"
      rel="noopener noreferrer"
    >
      {label}
    </a>
  )
}

/** Dernière case de la grille (2 colonnes dès sm, 3 dès lg) : elle s'étire pour toujours finir la ligne. */
function CustomRequestTile({ outfitCount, onContact }: { outfitCount: number; onContact: () => void }) {
  const smSpan = outfitCount % 2 === 0 ? 'sm:col-span-2' : 'sm:col-span-1'
  const lgSpan = ['lg:col-span-3', 'lg:col-span-2', 'lg:col-span-1'][outfitCount % 3]

  return (
    <section className={`hidden sm:block @container surface-contrast rounded-[22px] ${smSpan} ${lgSpan}`}>
      <div className="h-full p-7 lg:p-9 flex flex-col @2xl:flex-row justify-center @2xl:justify-between @2xl:items-center gap-5">
        <div>
          <h2 className="font-display text-3xl lg:text-4xl font-medium leading-[1.1] text-balance">Vous avez un autre modèle en tête ?</h2>
          <p className="text-[15px] opacity-85 leading-relaxed mt-3">Envoyez-moi votre inspiration et votre tissu.</p>
        </div>
        <div className="shrink-0">
          <CustomRequestAction label="Demander sur mesure" className="btn btn-on-contrast text-sm" onContact={onContact} />
        </div>
      </div>
    </section>
  )
}

export default function Collection() {
  usePageMeta('Collection — FamousOutfits', {
    description: 'Mes tenues faites pour vous, confectionnées pour tout type de personne.',
  })
  const [outfits, setOutfits] = useState<Outfit[]>([])
  const [category, setCategory] = useState('Tout')
  const [preview, setPreview] = useState<Outfit | null>(null)
  const [contactOpen, setContactOpen] = useState(false)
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

  const categories = ['Tout', ...Array.from(new Set(outfits.map((o) => o.category).filter(Boolean)))]
  const filtered = category === 'Tout' ? outfits : outfits.filter((o) => o.category === category)

  return (
    <div className="page-wrap py-8 sm:py-10 space-y-6 animate-fade-up">
      <div>
        <p className="chip bg-cream text-terracotta">Ma collection</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold mt-3">Mes tenues faites pour vous</h1>
        <p className="text-muted text-sm mt-2 max-w-xl leading-relaxed">
          Confectionnées avec soin pour tout type de personne. Choisissez votre modèle, son tissu, sa taille et ajoutez-le à votre panier.
        </p>
      </div>

      {categories.length > 2 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-10 px-4 rounded-full text-xs font-bold shrink-0 border transition cursor-pointer ${
                category === cat
                  ? 'chat-bubble-user bg-terracotta border-terracotta text-white'
                  : 'bg-surface border-line text-muted hover:text-ink'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {error && <p className="card p-4 text-sm text-terracotta" role="alert">{error}</p>}

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {[1, 2, 3].map((n) => <div key={n} className="card h-80 animate-pulse bg-cream/60" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-8 text-center">
          <Shirt className="mx-auto text-terracotta" size={36} strokeWidth={1.5} />
          <h2 className="font-display text-2xl font-bold mt-3">Les tenues arrivent bientôt</h2>
          <p className="text-sm text-muted mt-2">Les créations publiées apparaîtront ici.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {filtered.map((outfit) => {
            const cover = outfit.variants[0]?.photo || outfit.coverPhoto
            return (
              <article key={outfit.id} className="card image-zoom hover-lift group flex flex-col">
                <div className="relative h-52 sm:h-64 bg-cream overflow-hidden">
                  <Link to={`/collection/${outfit.id}`} className="block w-full h-full">
                    {cover ? (
                      <img src={cover} alt={outfit.name} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full grid place-items-center text-muted"><Shirt size={36} /></div>
                    )}
                  </Link>
                  <span className="absolute top-3 left-3 chip max-sm:!hidden bg-surface/92 text-ink pointer-events-none">{outfit.category}</span>
                  {outfit.videoUrl && (
                    <span className="absolute top-2 right-2 sm:top-3 sm:right-3 chip max-sm:!p-2 bg-black/70 text-white pointer-events-none">
                      <Play size={11} fill="currentColor" /><span className="max-sm:sr-only">Vidéo</span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setPreview(outfit)}
                    aria-label={`Aperçu rapide de ${outfit.name}`}
                    className="absolute bottom-2 right-2 sm:bottom-3 sm:right-3 chip max-sm:!p-0 max-sm:w-10 max-sm:h-10 max-sm:justify-center bg-surface/95 text-ink border border-line shadow-sm hover:border-terracotta hover:text-terracotta cursor-pointer"
                  >
                    <Eye className="size-4 sm:size-[13px]" /><span className="max-sm:sr-only">Aperçu</span>
                  </button>
                </div>

                <Link to={`/collection/${outfit.id}`} className="p-3 sm:p-4 flex-1 flex flex-col">
                  <span className="text-[10px] font-bold uppercase tracking-wide sm:tracking-widest text-muted">Réf. {outfit.reference}</span>
                  <h2 className="font-display font-bold text-xl sm:text-2xl leading-tight mt-0.5 break-words">{outfit.name}</h2>
                  {outfit.description && <p className="hidden sm:line-clamp-2 text-xs text-muted mt-1">{outfit.description}</p>}
                  <p className="text-terracotta font-bold text-sm mt-2">{formatPrice(outfit.price, outfit.currency)}</p>
                  {outfit.variants.length > 0 && (
                    <div className="flex flex-wrap gap-1 sm:gap-1.5 mt-2.5 sm:mt-3">
                      {outfit.variants.slice(0, 5).map((v) => (
                        <img key={v.id} src={v.photo} alt={v.name} title={v.name} loading="lazy" decoding="async" className="w-6 h-6 sm:w-8 sm:h-8 rounded-md object-cover border border-line" />
                      ))}
                    </div>
                  )}
                  <span className="text-terracotta font-semibold text-xs mt-auto pt-3 inline-block">
                    <span className="sm:hidden">Choisir →</span>
                    <span className="hidden sm:inline">Voir les tissus & tailles →</span>
                  </span>
                </Link>
              </article>
            )
          })}
          <CustomRequestTile outfitCount={filtered.length} onContact={() => setContactOpen(true)} />
        </div>
      )}

      {/* Mobile : le bloc sur mesure devient un simple bouton sous les cartes */}
      {!loading && (
        <div className="sm:hidden">
          <CustomRequestAction
            label="Demander un modèle sur mesure"
            className="btn btn-outline !bg-transparent !border-ink w-full text-sm"
            onContact={() => setContactOpen(true)}
          />
        </div>
      )}

      {preview && <QuickPreviewModal outfit={preview} onClose={() => setPreview(null)} />}
      {contactOpen && <ContactModal onClose={() => setContactOpen(false)} />}
    </div>
  )
}

export function OutfitDetail() {
  const { id = '' } = useParams()
  return <OutfitDetailContent key={id} outfitId={id} />
}

function OutfitDetailContent({ outfitId }: { outfitId: string }) {
  const { settings } = useSettings()
  const { addItem, openCart } = useCart()
  const [outfit, setOutfit] = useState<Outfit | null>(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [activeIndex, setActiveIndex] = useState(0) // 0..variants.length-1 = photos, variants.length = video
  const [size, setSize] = useState('')
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [added, setAdded] = useState(false)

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
        if (data) setSize(data.sizes[0] ?? '')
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

  const photos = outfit.variants.length > 0
    ? outfit.variants
    : outfit.coverPhoto
      ? [{ id: 'default', outfitId: outfit.id, name: outfit.name, hex: null, photo: outfit.coverPhoto, order: 1, published: true }]
      : []

  const safeVideo = safeExternalUrl(outfit.videoUrl)
  const hasVideo = Boolean(safeVideo)
  const videoSlotIndex = photos.length
  const isVideoSelected = hasVideo && activeIndex === videoSlotIndex
  const selectedVariant = !isVideoSelected ? (photos[activeIndex] ?? photos[0]) : photos[0]
  const isDirect = safeVideo ? isDirectVideoUrl(safeVideo) : false
  const embedVideo = safeVideo && !isDirect ? getVideoEmbedUrl(safeVideo) : null

  const handleAddToCart = () => {
    addItem({
      outfitId: outfit.id,
      reference: outfit.reference,
      name: outfit.name,
      description: outfit.description,
      variantName: selectedVariant?.name ?? '',
      photo: selectedVariant?.photo ?? '',
      size,
      unitPrice: outfit.price,
      currency: outfit.currency,
    })
    setAdded(true)
    window.setTimeout(() => setAdded(false), 1800)
  }

  const waMessage = `Bonjour Mechide ! Je suis intéressée par [${outfit.reference}] « ${outfit.name} »${selectedVariant ? ` — ${selectedVariant.name}` : ''}${size ? `, taille ${size}` : ''}.`

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 animate-fade-up">
      <Link to="/collection" className="text-terracotta font-semibold text-sm inline-flex items-center gap-1.5 min-h-11">
        <ArrowLeft size={15} />
        Retour à la collection
      </Link>

      <div className="grid md:grid-cols-[1.08fr_0.92fr] gap-6 lg:gap-10 items-start">
        {/* Grande scène + miniatures (photos avec libellés + vidéo dans la suite) */}
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-[28px] bg-cream border border-line">
            {isVideoSelected && safeVideo ? (
              isDirect ? (
                <video
                  src={safeVideo}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full h-[400px] sm:h-[490px] object-contain bg-black"
                />
              ) : embedVideo ? (
                <iframe
                  src={embedVideo}
                  title={`Vidéo — ${outfit.name}`}
                  className="w-full h-[400px] sm:h-[490px] bg-black"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              ) : (
                <div className="w-full h-[400px] grid place-items-center p-6 text-center bg-black text-white">
                  <div className="space-y-3">
                    <Play size={36} className="mx-auto text-rose" />
                    <p className="text-sm text-stone-300">Ouvrir la vidéo sur {videoProvider(safeVideo)}</p>
                    <a href={safeVideo} target="_blank" rel="noopener noreferrer" className="btn bg-white text-black">
                      Ouvrir<ExternalLink size={15} />
                    </a>
                  </div>
                </div>
              )
            ) : selectedVariant?.photo ? (
              <button
                type="button"
                onClick={() => setLightboxIndex(Math.min(activeIndex, photos.length - 1))}
                aria-label="Agrandir cette photo"
                className="block w-full relative group cursor-zoom-in"
              >
                <img
                  src={selectedVariant.photo}
                  alt={`${outfit.name} — ${selectedVariant.name}`}
                  decoding="async"
                  className="w-full h-[400px] sm:h-[490px] object-cover"
                />
                <span className="absolute bottom-3 right-3 chip bg-black/65 text-white backdrop-blur-xs">
                  <ZoomIn size={13} />Cliquer pour zoomer
                </span>
              </button>
            ) : (
              <div className="w-full h-[400px] grid place-items-center text-muted"><Shirt size={48} /></div>
            )}
            <span className="absolute top-4 left-4 chip bg-surface/92 text-ink pointer-events-none">{outfit.category}</span>
          </div>

          {/* Bandeau de miniatures : chaque photo avec son libellé + la vidéo à la suite */}
          {(photos.length > 0 || hasVideo) && (
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1" role="group" aria-label="Autres tissus, couleurs et vidéo">
              {photos.map((item, index) => {
                const selected = !isVideoSelected && activeIndex === index
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    aria-pressed={selected}
                    className={`shrink-0 w-24 text-left rounded-2xl p-1.5 border-2 transition cursor-pointer ${
                      selected ? 'border-terracotta bg-cream' : 'border-transparent bg-surface hover:border-line'
                    }`}
                  >
                    <img src={item.photo} alt={item.name} loading="lazy" decoding="async" className="w-full aspect-square object-cover rounded-xl" />
                    <span className="flex items-center gap-1 text-[11px] font-semibold leading-tight mt-1.5 px-0.5">
                      {item.hex && <span className="w-2.5 h-2.5 rounded-full border border-line shrink-0" style={{ background: item.hex }} />}
                      <span className="truncate">{item.name}</span>
                    </span>
                  </button>
                )
              })}

              {hasVideo && (
                <button
                  type="button"
                  onClick={() => setActiveIndex(videoSlotIndex)}
                  aria-pressed={isVideoSelected}
                  className={`shrink-0 w-24 text-left rounded-2xl p-1.5 border-2 transition cursor-pointer ${
                    isVideoSelected ? 'border-terracotta bg-cream' : 'border-transparent bg-surface hover:border-line'
                  }`}
                >
                  <div className="w-full aspect-square rounded-xl surface-contrast grid place-items-center text-rose">
                    <Play size={26} fill="currentColor" />
                  </div>
                  <span className="block text-[11px] font-semibold leading-tight mt-1.5 px-0.5 truncate">Vidéo</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Infos & actions */}
        <div className="space-y-5">
          <div>
            <span className="chip bg-cream text-terracotta text-[11px]">Référence : {outfit.reference}</span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold leading-tight mt-3">{outfit.name}</h1>
            {selectedVariant && !isVideoSelected && (
              <p className="text-sm font-semibold text-terracotta mt-1">Sélection : {selectedVariant.name}</p>
            )}
            {outfit.description && <p className="text-muted mt-3 leading-relaxed text-sm">{outfit.description}</p>}
            <p className="text-ink font-display text-3xl font-bold mt-4">{formatPrice(outfit.price, outfit.currency)}</p>
          </div>

          {outfit.sizes.length > 0 && (
            <section>
              <h2 className="font-semibold text-sm mb-2">Choisissez votre taille</h2>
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

          <div className="space-y-2.5 pt-1">
            <button type="button" onClick={handleAddToCart} className="btn btn-primary w-full">
              {added ? <><Check size={17} />Ajouté au panier</> : <><ShoppingBag size={17} />Ajouter au panier</>}
            </button>
            {added && (
              <button type="button" onClick={openCart} className="btn btn-outline w-full text-sm">
                Voir mon panier & télécharger le PDF
              </button>
            )}
            {settings.whatsapp && (
              <a
                className="btn btn-wa w-full"
                href={waLink(settings.whatsapp, waMessage)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={17} />
                Poser une question sur WhatsApp
              </a>
            )}
          </div>

          <p className="text-xs text-muted leading-relaxed">
            Ajoutez vos tenues favorites au panier : un récapitulatif PDF avec toutes les références sera généré pour l’envoyer en privé à Mechide.
          </p>
        </div>
      </div>

      {lightboxIndex !== null && photos.length > 0 && (
        <ImageLightbox
          images={photos.map((p) => ({ src: p.photo, caption: p.name }))}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </div>
  )
}
