import { CheckCircle2, Download, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatPrice } from '../lib/format'
import { downloadOrderPdf } from '../lib/pdf'
import { waLink } from '../theme'
import { useCart } from './CartContext'
import { useSettings } from './SettingsContext'

function generateOrderRef() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = new Uint8Array(4)
  crypto.getRandomValues(bytes)
  return 'CMD-' + Array.from(bytes, (b) => chars[b % chars.length]).join('')
}

export default function CartDrawer() {
  const { items, isOpen, closeCart, updateQty, removeItem, clearCart } = useCart()
  const { settings } = useSettings()
  const [clientName, setClientName] = useState('')
  const [note, setNote] = useState('')
  const [validatedRef, setValidatedRef] = useState<string | null>(null)
  const [lastSummary, setLastSummary] = useState('')

  useEffect(() => {
    if (!isOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeCart()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isOpen, closeCart])

  if (!isOpen) return null

  const allPriced = items.length > 0 && items.every((i) => i.unitPrice !== null)
  const currency = items[0]?.currency || 'FCFA'
  const total = items.reduce((sum, i) => sum + (i.unitPrice ?? 0) * i.qty, 0)

  const handleValidate = () => {
    if (items.length === 0) return
    const orderRef = generateOrderRef()
    downloadOrderPdf({
      orderRef,
      clientName,
      note,
      items: items.map((item) => ({
        reference: item.reference,
        name: item.name,
        variantName: item.variantName,
        size: item.size,
        qty: item.qty,
        unitPrice: item.unitPrice,
        currency: item.currency,
        description: item.description,
      })),
    })

    const summary =
      `Bonjour Mechide ! Voici ma commande FamousOutfits (${orderRef}) :\n` +
      items
        .map(
          (i) =>
            `- [${i.reference}] ${i.name}${i.variantName ? ` (${i.variantName})` : ''}${i.size ? `, taille ${i.size}` : ''} x${i.qty}`,
        )
        .join('\n') +
      (note.trim() ? `\nNote : ${note.trim()}` : '') +
      '\n\nJe vous envoie aussi le PDF récapitulatif.'

    setLastSummary(summary)
    setValidatedRef(orderRef)
    clearCart()
  }

  const handleClose = () => {
    setValidatedRef(null)
    closeCart()
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex justify-end"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Votre panier FamousOutfits"
    >
      <div
        className="w-full max-w-md h-full bg-ivory border-l border-line shadow-2xl flex flex-col animate-fade-up"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="px-5 py-4 border-b border-line flex items-center justify-between bg-surface">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-full bg-cream text-terracotta grid place-items-center">
              <ShoppingBag size={19} />
            </span>
            <div>
              <h2 className="font-display text-2xl font-bold leading-none">Mon panier</h2>
              <p className="text-xs text-muted mt-0.5">
                {validatedRef ? `Commande ${validatedRef}` : `${items.reduce((s, i) => s + i.qty, 0)} article(s)`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fermer le panier"
            className="w-11 h-11 rounded-full grid place-items-center hover:bg-cream cursor-pointer"
          >
            <X size={20} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {validatedRef ? (
            <div className="text-center py-6 space-y-4">
              <CheckCircle2 size={54} className="mx-auto text-green-600" strokeWidth={1.5} />
              <h3 className="font-display text-3xl font-bold">PDF téléchargé !</h3>
              <p className="text-sm text-muted leading-relaxed">
                Votre récapitulatif <strong className="text-ink">{validatedRef}</strong> contient les références exactes de vos tenues.
                <br /><br />
                <strong className="text-ink">Envoyez ce PDF en privé à Mechide</strong> pour qu’elle confirme votre commande et vos mesures.
              </p>
              <div className="space-y-2.5 pt-2">
                {settings.whatsapp && (
                  <a
                    href={waLink(settings.whatsapp, lastSummary)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-wa w-full"
                  >
                    <MessageCircle size={17} />
                    Envoyer sur WhatsApp
                  </a>
                )}
                <Link
                  to="/a-propos"
                  onClick={handleClose}
                  className="btn btn-outline w-full"
                >
                  Je ne sais pas comment la contacter → Voir les contacts
                </Link>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-12 space-y-3">
              <ShoppingBag size={40} className="mx-auto text-muted/60" strokeWidth={1.5} />
              <h3 className="font-display text-2xl font-bold">Votre panier est vide</h3>
              <p className="text-sm text-muted">Choisissez une tenue dans la collection pour l’ajouter ici.</p>
              <Link to="/collection" onClick={handleClose} className="btn btn-primary inline-flex">
                Voir la collection
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {items.map((item) => (
                  <article key={item.key} className="card p-3 flex gap-3 items-start">
                    {item.photo && (
                      <img src={item.photo} alt={item.name} className="w-16 h-20 rounded-xl object-cover shrink-0 bg-cream" />
                    )}
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-terracotta">
                        Réf. {item.reference}
                      </span>
                      <h3 className="font-semibold text-sm leading-tight truncate">{item.name}</h3>
                      <p className="text-xs text-muted mt-0.5">
                        {item.variantName || 'Modèle standard'}
                        {item.size ? ` · Taille ${item.size}` : ''}
                      </p>
                      <p className="text-xs font-bold text-ink mt-1">
                        {item.unitPrice !== null ? formatPrice(item.unitPrice * item.qty, item.currency) : 'Prix à confirmer'}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <div className="inline-flex items-center gap-1 border border-line rounded-full p-0.5">
                          <button
                            type="button"
                            onClick={() => updateQty(item.key, -1)}
                            aria-label="Retirer 1"
                            className="w-8 h-8 rounded-full grid place-items-center hover:bg-cream cursor-pointer"
                          >
                            <Minus size={14} />
                          </button>
                          <span className="text-xs font-bold w-5 text-center">{item.qty}</span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.key, 1)}
                            aria-label="Ajouter 1"
                            className="w-8 h-8 rounded-full grid place-items-center hover:bg-cream cursor-pointer"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.key)}
                          aria-label={`Supprimer ${item.name}`}
                          className="w-9 h-9 rounded-full grid place-items-center text-muted hover:text-terracotta hover:bg-cream cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <div className="bg-cream rounded-2xl p-4 space-y-3">
                <label className="block text-xs font-bold">
                  Votre prénom (optionnel)
                  <input
                    className="input !min-h-11 mt-1 text-sm"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ex. Aïcha"
                  />
                </label>
                <label className="block text-xs font-bold">
                  Une précision ? (optionnel)
                  <textarea
                    className="input !min-h-16 mt-1 text-sm"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Couleur souhaitée, occasion, date voulue…"
                  />
                </label>
              </div>
            </>
          )}
        </div>

        {!validatedRef && items.length > 0 && (
          <footer className="p-5 border-t border-line bg-surface space-y-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted font-semibold">Total estimé</span>
              <span className="font-display text-2xl font-bold text-ink">
                {allPriced ? formatPrice(total, currency) : 'À confirmer'}
              </span>
            </div>
            <button type="button" onClick={handleValidate} className="btn btn-primary w-full">
              <Download size={17} />
              Passer la commande (PDF)
            </button>
            <p className="text-[11px] text-muted text-center leading-relaxed">
              Aucun paiement en ligne. Le PDF sera téléchargé pour l’envoyer en privé à Mechide.
            </p>
          </footer>
        )}
      </div>
    </div>
  )
}
