import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, MessageCircle, Shirt } from 'lucide-react'
import { formatPrice } from '../lib/format'
import { store } from '../lib/store'
import { waLink } from '../theme'

export default function Collection() {
  const outfits = store.outfits
  return (
    <div className="py-6 space-y-5">
      <div>
        <p className="chip bg-cream text-terracotta">Collection · pièces de l’atelier</p>
        <h1 className="font-display text-3xl font-black mt-3">La collection</h1>
        <p className="text-muted text-sm mt-2">Des shorts, petits sacs, culottes baddies et autres pièces confectionnées et vendues par l’atelier.</p>
      </div>
      {outfits.length === 0 ? (
        <div className="card p-8 text-center">
          <Shirt className="mx-auto text-terracotta" size={36} strokeWidth={1.5} />
          <h2 className="font-display text-xl font-bold mt-3">La collection arrive bientôt</h2>
          <p className="text-sm text-muted mt-2">Les tenues seront publiées depuis l’espace administratrice.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {outfits.map((outfit) => {
            const variants = outfit.variants.filter((variant) => variant.published)
            const cover = outfit.coverPhoto || variants[0]?.photo
            return (
              <Link key={outfit.id} to={`/collection/${outfit.id}`} className="card group overflow-hidden hover:shadow-lg transition">
                <div className="relative">
                  <img src={cover} alt={outfit.name} className="w-full h-44 sm:h-56 object-cover group-hover:scale-105 transition duration-300" />
                  <span className="absolute top-2 left-2 chip bg-white/90 text-ink !text-[10px]">{outfit.category}</span>
                </div>
                <div className="p-3">
                  <h2 className="font-display font-bold text-base leading-tight">{outfit.name}</h2>
                  <p className="text-xs text-muted mt-1 line-clamp-2">{outfit.description}</p>
                  <p className="text-terracotta font-bold text-sm mt-2">{formatPrice(outfit.price, outfit.currency)}</p>
                  <p className="text-[11px] text-muted mt-1">Tailles : {outfit.sizes.join(', ') || 'à définir'}</p>
                  {variants.length > 0 && (
                    <div className="flex gap-1.5 mt-3" aria-label={`${variants.length} variantes de tissu`}>
                      {variants.slice(0, 4).map((variant) => <img key={variant.id} src={variant.photo} alt={variant.name} title={variant.name} className="w-8 h-8 rounded-md object-cover border border-stone-200" />)}
                      {variants.length > 4 && <span className="text-[10px] text-muted self-center">+{variants.length - 4}</span>}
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
  const { id } = useParams()
  return <OutfitDetailContent key={id} outfitId={id ?? ''} />
}

function OutfitDetailContent({ outfitId }: { outfitId: string }) {
  const outfit = store.allOutfits.find((item) => item.id === outfitId && item.published)
  const [variantId, setVariantId] = useState(outfit?.variants.find((variant) => variant.published)?.id ?? '')
  const [size, setSize] = useState(outfit?.sizes[0] ?? '')

  if (!outfit) {
    return <div className="py-16 text-center"><p>Tenue introuvable ou masquée.</p><Link className="btn btn-outline mt-4" to="/collection">Retour à la collection</Link></div>
  }

  const variants = outfit.variants.filter((variant) => variant.published)
  const selectedVariant = variants.find((variant) => variant.id === variantId) ?? variants[0]
  const image = selectedVariant?.photo || outfit.coverPhoto
  const message = `Bonjour FamousOutfits ! Je veux « ${outfit.name} »${selectedVariant ? ` en ${selectedVariant.name}` : ''}${size ? `, taille ${size}` : ''}${outfit.price !== null ? ` (${formatPrice(outfit.price, outfit.currency)})` : ''}.`

  return (
    <div className="py-6 space-y-5">
      <Link to="/collection" className="text-terracotta font-semibold text-sm inline-flex items-center gap-1.5"><ArrowLeft size={15} />Toute la collection</Link>
      <div className="relative overflow-hidden rounded-3xl bg-cream">
        <img src={image} alt={`${outfit.name}${selectedVariant ? ` — ${selectedVariant.name}` : ''}`} className="w-full h-[420px] object-cover" />
        <span className="absolute top-4 left-4 chip bg-white/90 text-ink">{outfit.category}</span>
      </div>
      <div>
        <h1 className="font-display text-3xl font-black">{outfit.name}</h1>
        <p className="text-muted mt-2 leading-relaxed">{outfit.description}</p>
        <p className="text-terracotta font-display text-2xl font-bold mt-3">{formatPrice(outfit.price, outfit.currency)}</p>
      </div>

      {outfit.sizes.length > 0 && (
        <section>
          <h2 className="font-semibold text-sm mb-2">Tailles disponibles</h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Tailles disponibles">
            {outfit.sizes.map((item) => (
              <button key={item} onClick={() => setSize(item)} aria-pressed={size === item} className={`min-h-11 px-4 rounded-full border-2 font-semibold text-sm ${size === item ? 'border-terracotta bg-terracotta text-white' : 'border-stone-300 bg-white text-ink'}`}>{item}</button>
            ))}
          </div>
        </section>
      )}

      {variants.length > 0 && (
        <section>
          <h2 className="font-display text-xl font-bold">Tissu / motif</h2>
          <p className="text-xs text-muted mt-1">Choisissez une miniature pour voir la variante.</p>
          <div className="grid grid-cols-3 gap-3 mt-3" role="group" aria-label="Variantes de tissu ou de motif">
            {variants.map((variant) => (
              <button key={variant.id} onClick={() => setVariantId(variant.id)} aria-pressed={selectedVariant?.id === variant.id} className={`text-left rounded-2xl p-1.5 border-2 transition ${selectedVariant?.id === variant.id ? 'border-terracotta bg-cream' : 'border-transparent'}`}>
                <img src={variant.photo} alt={variant.name} className="w-full aspect-square object-cover rounded-xl" />
                <span className="block text-[11px] font-semibold leading-tight mt-1.5 px-0.5">{variant.name}</span>
              </button>
            ))}
          </div>
          {selectedVariant && <p className="text-sm text-muted mt-2">Sélection : <strong className="text-ink">{selectedVariant.name}</strong></p>}
        </section>
      )}

      <a className="btn btn-wa w-full" href={waLink(store.settings.whatsapp, message)} target="_blank" rel="noreferrer"><MessageCircle size={17} />Je veux celle-ci</a>
      <p className="text-xs text-muted text-center">La commande se fait par WhatsApp. Aucun paiement ou panier en ligne.</p>
      <p className="text-xs text-muted italic">Contenu de démonstration : nom, description, prix et tailles sont à valider dans l’espace admin.</p>
    </div>
  )
}
