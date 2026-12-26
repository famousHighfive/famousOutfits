import { useEffect, useState } from 'react'

const SPLASH_KEY = 'famousoutfits_splash_shown'

/** Écran d'ouverture à volets qui s'ouvre pour révéler l'accueil. */
export default function OpeningSplash() {
  const [phase, setPhase] = useState<'visible' | 'opening' | 'done'>(() => {
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'done'
      if (sessionStorage.getItem(SPLASH_KEY) === '1') return 'done'
    } catch { /* ignore */ }
    return 'visible'
  })

  useEffect(() => {
    if (phase === 'done') return
    const t1 = window.setTimeout(() => setPhase('opening'), 900)
    const t2 = window.setTimeout(() => {
      setPhase('done')
      try { sessionStorage.setItem(SPLASH_KEY, '1') } catch { /* ignore */ }
    }, 1750)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [phase])

  if (phase === 'done') return null

  const opening = phase === 'opening'

  return (
    <div
      className="fixed inset-0 z-[100] pointer-events-none flex overflow-hidden"
      aria-hidden="true"
    >
      {/* Volet gauche */}
      <div
        className="w-1/2 h-full flex items-center justify-end pr-1 sm:pr-2 transition-transform duration-[820ms] ease-[cubic-bezier(0.76,0,0.24,1)]"
        style={{
          background: 'var(--fo-bg)',
          transform: opening ? 'translateX(-100%)' : 'translateX(0)',
        }}
      >
        <span
          className="font-display font-bold tracking-[0.06em] text-[clamp(2.2rem,9vw,5.6rem)] leading-none select-none"
          style={{ color: 'var(--fo-ink)' }}
        >
          FAM
        </span>
      </div>

      {/* Volet droit */}
      <div
        className="w-1/2 h-full flex items-center justify-start pl-1 sm:pl-2 transition-transform duration-[820ms] ease-[cubic-bezier(0.76,0,0.24,1)]"
        style={{
          background: 'var(--fo-hero-split)',
          transform: opening ? 'translateX(100%)' : 'translateX(0)',
        }}
      >
        <span className="font-display font-bold tracking-[0.06em] text-[clamp(2.2rem,9vw,5.6rem)] leading-none text-white select-none">
          OUS
        </span>
      </div>

      {/* Filet central + loader discret */}
      <div
        className={`absolute inset-x-0 bottom-14 flex flex-col items-center gap-3 transition-opacity duration-300 ${
          opening ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <p className="text-[11px] font-bold uppercase tracking-[0.28em] px-4 py-1 rounded-full bg-black/55 text-white backdrop-blur-sm">
          FamousOutfits · Atelier
        </p>
        <span className="w-28 h-[2px] rounded-full bg-white/30 overflow-hidden">
          <span className="block h-full w-full bg-rose origin-left animate-[splash-line_0.85s_ease_both]" />
        </span>
      </div>
    </div>
  )
}
