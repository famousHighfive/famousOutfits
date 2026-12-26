import { CheckCircle2, Download, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatPrice } from '../lib/format'
import { waLink } from '../theme'
import { useCart } from './CartContext'
import ModalPortal from './ModalPortal'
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
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [validatedRef, setValidatedRef] = useState<string | null>(null)
  const [lastSummary, setLastSummary] = useState('')

  useEffect(() => {
    if (!isOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (confirmOpen) setConfirmOpen(false)
        else closeCart()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isOpen, confirmOpen, closeCart])

  if (!isOpen) return null

  const allPriced = items.length > 0 && items.every((i) => i.unitPrice !== null)
  const currency = items[0]?.currency || 'FCFA'
  const total = items.reduce((sum, i) => sum + (i.unitPrice ?? 0) * i.qty, 0)

  const handleValidate = async () => {
    if (items.length === 0) return
    const orderRef = generateOrderRef()
    const { downloadOrderPdf } = await import('../lib/pdf')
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
    setConfirmOpen(false)
    clearCart()
  }

  const handleClose = () => {
    setConfirmOpen(false)
    setValidatedRef(null)
    closeCart()
  }

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[110] h-dvh w-screen bg-black/50 backdrop-blur-xs flex justify-end"
        onClick={handleClose}
        role="dialog"
        aria-modal="true"
        aria-label="Votre panier FamousOutfits"
      >
        <div
          className="w-full max-w-md h-dvh bg-ivory border-l border-line shadow-2xl flex flex-col animate-fade-up"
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
            <button type="button" onClick={() => setConfirmOpen(true)} className="btn btn-primary w-full">
              <Download size={17} />
              Passer la commande (PDF)
            </button>
            <p className="text-[11px] text-muted text-center leading-relaxed">
              Aucun paiement en ligne. Le PDF sera téléchargé pour l’envoyer en privé à Mechide.
            </p>
          </footer>
        )}
      </div>

      {/* Modal de confirmation avant téléchargement du PDF et vidage du panier */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-[130] h-dvh w-screen bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(event) => { event.stopPropagation(); setConfirmOpen(false) }}
          role="dialog"
          aria-modal="true"
          aria-label="Confirmer la commande"
        >
          <div
            className="w-full max-w-sm max-h-[88dvh] overflow-y-auto bg-ivory border border-line rounded-[28px] p-6 shadow-2xl space-y-4 animate-fade-up"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="chip bg-cream text-terracotta">Confirmation</p>
                <h3 className="font-display text-3xl font-bold mt-2 leading-tight">Valider ma commande ?</h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                aria-label="Fermer la confirmation"
                className="w-10 h-10 rounded-full grid place-items-center hover:bg-cream cursor-pointer shrink-0"
              >
                <X size={19} />
              </button>
            </div>

            <div className="bg-surface border border-line rounded-2xl p-3.5 space-y-2 text-xs">
              {items.map((item) => (
                <div key={item.key} className="flex items-start justify-between gap-2 pb-2 border-b border-line/60 last:border-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="font-bold text-ink truncate">{item.name} × {item.qty}</p>
                    <p className="text-muted">
                      Réf. {item.reference}
                      {item.variantName ? ` · ${item.variantName}` : ''}
                      {item.size ? ` · ${item.size}` : ''}
                    </p>
                  </div>
                  <span className="font-bold text-terracotta shrink-0">
                    {item.unitPrice !== null ? formatPrice(item.unitPrice * item.qty, item.currency) : 'À définir'}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between pt-2 border-t border-line text-sm">
                <span className="font-semibold text-muted">Total estimé</span>
                <span className="font-display text-xl font-bold text-ink">
                  {allPriced ? formatPrice(total, currency) : 'À confirmer'}
                </span>
              </div>
            </div>

            {(clientName.trim() || note.trim()) && (
              <div className="bg-cream rounded-2xl p-3 text-xs text-ink space-y-1">
                {clientName.trim() && <p><strong>Prénom :</strong> {clientName.trim()}</p>}
                {note.trim() && <p><strong>Note :</strong> {note.trim()}</p>}
              </div>
            )}

            <p className="text-xs text-muted leading-relaxed">
              Votre récapitulatif <strong>PDF</strong> sera téléchargé et votre panier sera vidé. Il suffira de l’envoyer en privé à Mechide pour finaliser.
            </p>

            <div className="space-y-2 pt-1">
              <button type="button" onClick={() => void handleValidate()} className="btn btn-primary w-full text-sm">
                <Download size={16} />
                Confirmer et télécharger le PDF
              </button>
              <button type="button" onClick={() => setConfirmOpen(false)} className="btn btn-outline w-full text-sm">
                Revenir modifier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </ModalPortal>
  )
}
