import { ChevronLeft, ChevronRight, HelpCircle, X } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import AgossiAvatar from './AgossiAvatar'
import ModalPortal from './ModalPortal'

export interface HelpStep {
  title: string
  text: string
  /** Sélecteur CSS (ex: `[data-tour="cat-form"]`) vers l'élément à mettre en lumière. */
  target?: string
}

interface Rect {
  top: number
  left: number
  width: number
  height: number
}

const PAD = 8
const MARGIN = 12
const POPOVER_W = 340

function seenKey(storageKey: string) {
  return `fo_tour_seen_${storageKey}`
}

/**
 * Visite guidée interactive présentée par Agossi.
 * S'ouvre automatiquement la première fois sur chaque onglet admin,
 * pointe chaque zone utile avec un halo et permet de cliquer « Suivant » ou « Passer ».
 */
export default function AdminHelpGuide({
  storageKey,
  heading,
  steps,
}: {
  storageKey: string
  heading: string
  steps: HelpStep[]
}) {
  const [active, setActive] = useState(false)
  const [index, setIndex] = useState(0)
  const [rect, setRect] = useState<Rect | null>(null)
  const [popHeight, setPopHeight] = useState(210)
  const popRef = useRef<HTMLDivElement | null>(null)

  const markSeen = useCallback(() => {
    try {
      localStorage.setItem(seenKey(storageKey), '1')
    } catch { /* ignore */ }
  }, [storageKey])

  const closeTour = useCallback(() => {
    markSeen()
    setActive(false)
    setIndex(0)
    setRect(null)
  }, [markSeen])

  const startTour = () => {
    setIndex(0)
    setActive(true)
  }

  // Ouverture automatique au premier passage sur cet onglet
  useEffect(() => {
    if (steps.length === 0) return
    let alreadySeen = false
    try {
      alreadySeen = localStorage.getItem(seenKey(storageKey)) === '1'
    } catch {
      alreadySeen = true
    }
    if (alreadySeen) return
    const timer = window.setTimeout(() => {
      setIndex(0)
      setActive(true)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [storageKey, steps.length])

  const current = steps[index]

  // Mesure et scroll vers l'élément ciblé
  useEffect(() => {
    if (!active || !current) return

    const selector = current.target
    const measure = () => {
      if (!selector) {
        setRect(null)
        return
      }
      const el = document.querySelector<HTMLElement>(selector)
      if (!el) {
        setRect(null)
        return
      }
      const r = el.getBoundingClientRect()
      if (r.width === 0 && r.height === 0) {
        setRect(null)
        return
      }
      setRect({
        top: Math.max(0, r.top - PAD),
        left: Math.max(0, r.left - PAD),
        width: Math.min(window.innerWidth, r.width + PAD * 2),
        height: r.height + PAD * 2,
      })
    }

    const targetEl = selector ? document.querySelector<HTMLElement>(selector) : null
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }

    measure()
    const t1 = window.setTimeout(measure, 180)
    const t2 = window.setTimeout(measure, 420)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)

    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [active, current])

  // Mesure la hauteur réelle du popover pour bien le placer dans l'écran
  useLayoutEffect(() => {
    if (!active || !popRef.current) return
    setPopHeight(popRef.current.getBoundingClientRect().height || 210)
  }, [active, index, rect])

  // Navigation clavier
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeTour()
      else if (e.key === 'ArrowRight') {
        if (index < steps.length - 1) setIndex((i) => i + 1)
        else closeTour()
      } else if (e.key === 'ArrowLeft' && index > 0) {
        setIndex((i) => i - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, index, steps.length, closeTour])

  // Calcul de la position optimale du petit modal (jamais coupé sur mobile)
  const getPopoverStyle = (): React.CSSProperties => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 390
    const vh = typeof window !== 'undefined' ? window.innerHeight : 760
    const width = Math.min(POPOVER_W, vw - MARGIN * 2)

    if (!rect) {
      return {
        width,
        left: (vw - width) / 2,
        top: Math.max(MARGIN, (vh - popHeight) / 2),
      }
    }

    const spaceBelow = vh - (rect.top + rect.height) - MARGIN
    const spaceAbove = rect.top - MARGIN
    let top: number

    if (spaceBelow >= popHeight + 10) {
      top = rect.top + rect.height + 12
    } else if (spaceAbove >= popHeight + 10) {
      top = rect.top - popHeight - 12
    } else {
      top = Math.max(MARGIN, Math.min(vh - popHeight - MARGIN, (vh - popHeight) / 2))
    }

    const centerTarget = rect.left + rect.width / 2
    const left = Math.max(MARGIN, Math.min(vw - width - MARGIN, centerTarget - width / 2))

    return { width, left, top }
  }

  if (steps.length === 0) return null

  const isLast = index === steps.length - 1

  return (
    <>
      {/* Bouton discret permettant de relancer la visite guidée à tout moment */}
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={startTour}
          className="inline-flex items-center gap-2 rounded-full bg-cream border border-terracotta/25 px-3 py-1.5 text-xs font-semibold text-ink hover:border-terracotta transition cursor-pointer"
          title={heading}
        >
          <AgossiAvatar size={22} />
          <HelpCircle size={13} className="text-terracotta" />
          <span>Visite guidée</span>
        </button>
      </div>

      {active && current && (
        <ModalPortal lockScroll={false}>
          <div className="fixed inset-0 z-[120]" role="dialog" aria-modal="true" aria-label={`Guide d’Agossi : ${current.title}`}>
            {/* Fond assombri si aucun élément ciblé */}
            {!rect && (
              <div
                className="fixed inset-0 bg-[#0F0B10]/55 backdrop-blur-[1px] transition-opacity"
                onClick={closeTour}
              />
            )}

            {/* Halo spotlight autour de la zone ciblée */}
            {rect && (
              <>
                <div
                  className="fixed inset-0 bg-transparent"
                  onClick={closeTour}
                  aria-hidden="true"
                />
                <div
                  className="fixed rounded-2xl pointer-events-none transition-all duration-300 ease-out"
                  style={{
                    top: rect.top,
                    left: rect.left,
                    width: rect.width,
                    height: rect.height,
                    boxShadow: '0 0 0 9999px rgba(15, 11, 16, 0.56)',
                    outline: '2px solid var(--fo-accent)',
                    outlineOffset: '2px',
                  }}
                />
              </>
            )}

            {/* Petit modal d'explication d'Agossi */}
            <div
              ref={popRef}
              className="fixed z-[121] bg-surface border border-line rounded-3xl shadow-2xl p-4 sm:p-5 space-y-3 transition-all duration-200 ease-out animate-fade-up"
              style={getPopoverStyle()}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <AgossiAvatar size={38} />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-terracotta">
                      Agossi · Étape {index + 1} / {steps.length}
                    </p>
                    <h3 className="font-display text-xl font-bold leading-tight text-ink truncate">
                      {current.title}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeTour}
                  aria-label="Passer la visite"
                  className="w-8 h-8 rounded-full bg-cream text-muted hover:text-ink grid place-items-center shrink-0 cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              <p className="text-xs sm:text-sm text-muted leading-relaxed">
                {current.text}
              </p>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-line/70">
                <div className="flex items-center gap-1" aria-hidden="true">
                  {steps.map((s, i) => (
                    <span
                      key={s.title}
                      className={`h-1.5 rounded-full transition-all ${
                        i === index ? 'w-5 bg-terracotta' : 'w-1.5 bg-line'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={closeTour}
                    className="px-2.5 py-1.5 rounded-full text-xs font-semibold text-muted hover:text-ink cursor-pointer"
                  >
                    Passer
                  </button>
                  {index > 0 && (
                    <button
                      type="button"
                      onClick={() => setIndex((i) => Math.max(0, i - 1))}
                      aria-label="Précédent"
                      className="w-8 h-8 rounded-full border border-line text-ink hover:bg-cream grid place-items-center cursor-pointer"
                    >
                      <ChevronLeft size={15} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (isLast) closeTour()
                      else setIndex((i) => i + 1)
                    }}
                    className="btn btn-primary !min-h-8 !py-1.5 !px-3.5 text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    {isLast ? 'Terminer' : 'Suivant'}
                    {!isLast && <ChevronRight size={14} />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </>
  )
}
