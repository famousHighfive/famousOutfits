import { ArrowUpRight, Heart, House, Menu, Music2, Play, Scissors, Shirt, ShoppingBag, Sparkles, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { safeExternalUrl } from '../theme'
import AgossiAvatar from './AgossiAvatar'
import { FacebookIcon, InstagramIcon, YoutubeIcon } from './BrandIcons'
import { useCart } from './CartContext'
import ModalPortal from './ModalPortal'
import { useSettings } from './SettingsContext'
import { useTheme } from './ThemeProvider'
import { ThemePickerGrid, ThemeToggleCompact } from './ThemeToggle'

const AgossiChatDrawer = lazy(() => import('./AgossiChat'))
const CartDrawer = lazy(() => import('./CartDrawer'))
const CURRENT_YEAR = new Date().getFullYear()

const NAV = [
  { to: '/', label: 'Accueil', icon: House },
  { to: '/collection', label: 'Collection', icon: Shirt },
  { to: '/realisations', label: 'Réalisations', icon: Sparkles },
  { to: '/videos', label: 'Vidéos', icon: Play },
]

function CotonouClock() {
  const [time, setTime] = useState('')

  useEffect(() => {
    const update = () => {
      try {
        const formatted = new Intl.DateTimeFormat('fr-FR', {
          timeZone: 'Africa/Porto-Novo',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }).format(new Date())
        setTime(formatted)
      } catch {
        setTime('')
      }
    }
    update()
    const id = window.setInterval(update, 1000)
    return () => window.clearInterval(id)
  }, [])

  if (!time) return null
  return (
    <span className="font-mono text-[11px] tracking-[0.16em] uppercase" style={{ color: 'var(--fo-footer-muted)' }}>
      COTONOU · {time}
    </span>
  )
}

export default function Layout({ children }: { children: ReactNode }) {
  const [menu, setMenu] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [chatFolded, setChatFolded] = useState(false)
  const { settings } = useSettings()
  const { count, isOpen: cartOpen, openCart } = useCart()
  const { mode } = useTheme()
  const loc = useLocation()

  const isMeasure = loc.pathname.startsWith('/mesure')
  const isAdminPage = loc.pathname.startsWith('/admin')
  const isVideoPlayer = loc.pathname.startsWith('/videos/')

  useEffect(() => {
    if (!menu) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenu(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menu])

  // Mobile : la bulle d'Agossi se replie sur son avatar au premier défilement, ou après 6 secondes
  useEffect(() => {
    if (!settings.assistantEnabled || chatFolded) return
    const onScroll = () => { if (window.scrollY > 40) setChatFolded(true) }
    const timer = window.setTimeout(() => setChatFolded(true), 6000)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [settings.assistantEnabled, chatFolded])

  if (isMeasure || isAdminPage || isVideoPlayer) return <>{children}</>

  const instagram = safeExternalUrl(settings.instagram)
  const tiktok = safeExternalUrl(settings.tiktok)
  const youtube = safeExternalUrl(settings.youtube)
  const facebook = safeExternalUrl(settings.facebook)

  return (
    <div className="relative z-10 min-h-screen flex flex-col pb-[76px] md:pb-0">
      <header className="sticky top-0 z-40 surface-header backdrop-blur-xl">
        <div className="page-wrap h-16 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2.5 min-w-0" aria-label="FamousOutfits — accueil">
            {/* Pastille masquée quand la place manque (très petit mobile, tablette) : le nom reste entier */}
            <span className="chat-bubble-user w-9 h-9 max-[359px]:hidden md:max-lg:hidden rounded-full bg-terracotta text-white grid place-items-center font-display text-xl font-bold shadow-sm shrink-0">
              {mode === 'mechide' ? <Heart size={18} className="fill-white" /> : 'F'}
            </span>
            <span className="font-display font-bold text-2xl tracking-tight truncate">
              Famous<span className="text-terracotta italic">Outfits</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-2.5 lg:gap-5 text-[11px] lg:text-xs font-bold uppercase tracking-normal lg:tracking-[0.14em] whitespace-nowrap" aria-label="Navigation haute">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === '/'}
                className={({ isActive }) =>
                  `transition-colors py-2 ${isActive ? 'text-terracotta' : 'text-muted hover:text-ink'}`
                }
              >
                {n.label}
              </NavLink>
            ))}
            <NavLink
              to="/a-propos"
              className={({ isActive }) =>
                `transition-colors py-2 ${isActive ? 'text-terracotta' : 'text-muted hover:text-ink'}`
              }
            >
              À propos
            </NavLink>
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <ThemeToggleCompact />
            <button
              type="button"
              onClick={openCart}
              aria-label={`Ouvrir le panier (${count} article${count > 1 ? 's' : ''})`}
              className="relative w-11 h-11 rounded-full border border-line bg-surface text-ink grid place-items-center hover:border-terracotta hover:text-terracotta transition cursor-pointer"
            >
              <ShoppingBag size={18} />
              {count > 0 && (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-terracotta text-white chat-bubble-user text-[10px] font-extrabold grid place-items-center">
                  {count}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMenu(true)}
              aria-label="Ouvrir le menu"
              className="w-11 h-11 -mr-1 grid place-items-center rounded-full hover:bg-cream transition cursor-pointer"
            >
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full">{children}</main>

      {/* Footer style éditorial FWS */}
      <footer className="surface-footer mt-16 pt-12 pb-8 overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-full bg-white/10 text-rose grid place-items-center">
                  <Scissors size={17} />
                </span>
                <span className="font-display text-2xl font-bold tracking-tight">famousoutfits</span>
              </div>
              <p className="text-[11px] uppercase tracking-[0.2em]" style={{ color: 'var(--fo-footer-muted)' }}>
                Atelier de couture — Cotonou & à distance
              </p>
            </div>

            <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] font-bold uppercase tracking-[0.18em]" aria-label="Liens de pied de page">
              <Link to="/collection" className="hover:text-rose transition">Collection</Link>
              <Link to="/realisations" className="hover:text-rose transition">Réalisations</Link>
              <Link to="/videos" className="hover:text-rose transition">Vidéos</Link>
              <Link to="/a-propos" className="hover:text-rose transition">À propos</Link>
              <Link to="/a-propos#contact" className="hover:text-rose transition">Contact</Link>
            </nav>

            <CotonouClock />
          </div>

          <div className="border-t border-white/12 pt-8">
            <p
              className="font-display font-bold leading-[0.86] tracking-[-0.03em] text-[clamp(3.1rem,13vw,9.8rem)] select-none"
              style={{ color: 'var(--fo-footer-text)' }}
            >
              Famous Outfits
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-[11px] uppercase tracking-[0.16em]" style={{ color: 'var(--fo-footer-muted)' }}>
            <p>© {CURRENT_YEAR} FamousOutfits — Créé par FixWebSites</p>
            <div className="flex flex-wrap items-center gap-4">
              {mode === 'mechide' && (
                <span className="inline-flex items-center gap-1 text-rose">
                  <Heart size={12} className="fill-rose" /> Édition Mechide
                </span>
              )}
              <Link to="/admin" className="underline underline-offset-4 hover:text-white transition">Accès</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Bouton flottant Agossi */}
      {settings.assistantEnabled && !chatOpen && (
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          aria-label="Ouvrir le chat avec Agossi, l’assistante de Mechide"
          className={`fixed right-4 bottom-24 md:bottom-6 z-40 group flex items-center gap-2.5 bg-surface border border-line rounded-full pl-1.5 pr-4 py-1.5 shadow-xl hover:border-terracotta hover:-translate-y-0.5 transition-all duration-300 cursor-pointer ${chatFolded ? 'max-md:gap-0 max-md:pr-1.5' : ''}`}
        >
          <AgossiAvatar size={40} />
          <span className={`text-left leading-tight whitespace-nowrap overflow-hidden max-w-32 transition-all duration-300 ${chatFolded ? 'max-md:max-w-0 max-md:opacity-0' : ''}`}>
            <span className="block text-xs font-extrabold text-ink">Agossi</span>
            <span className="block text-[10px] font-semibold text-terracotta">Une question ?</span>
          </span>
        </button>
      )}

      {chatOpen && (
        <Suspense fallback={null}>
          <AgossiChatDrawer onClose={() => setChatOpen(false)} />
        </Suspense>
      )}

      {cartOpen && (
        <Suspense fallback={null}>
          <CartDrawer />
        </Suspense>
      )}

      {/* Navigation mobile fixe en bas */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 surface-nav backdrop-blur-xl pb-[env(safe-area-inset-bottom)]" aria-label="Navigation principale mobile">
        <div className="grid grid-cols-4">
          {NAV.map((n) => {
            const Icon = n.icon
            return (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === '/'}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 h-[68px] text-[11px] font-bold transition-colors ${
                    isActive ? 'text-terracotta' : 'text-muted hover:text-ink'
                  }`
                }
              >
                <Icon size={20} strokeWidth={1.8} />
                {n.label}
              </NavLink>
            )
          })}
        </div>
      </nav>

      {/* Menu latéral */}
      {menu && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-[110] h-dvh w-screen bg-black/45 backdrop-blur-xs"
            onClick={() => setMenu(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Menu de navigation"
          >
            <div
              className="absolute right-0 top-0 h-dvh w-[min(90vw,350px)] bg-ivory p-6 shadow-2xl overflow-y-auto space-y-6 animate-fade-up"
              onClick={(event) => event.stopPropagation()}
            >
            <div className="flex justify-between items-center">
              <span className="font-display font-bold text-2xl">Menu</span>
              <button
                type="button"
                onClick={() => setMenu(false)}
                className="w-11 h-11 grid place-items-center rounded-full hover:bg-cream cursor-pointer"
                aria-label="Fermer le menu"
              >
                <X size={21} />
              </button>
            </div>

            <ThemePickerGrid />

            <div className="space-y-1 border-t border-line pt-4">
              <Link to="/a-propos" className="flex items-center justify-between min-h-12 font-semibold border-b border-line" onClick={() => setMenu(false)}>
                À propos & contacts<ArrowUpRight size={17} />
              </Link>
              <button
                type="button"
                onClick={() => { setMenu(false); openCart() }}
                className="w-full flex items-center justify-between min-h-12 font-semibold border-b border-line text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5"><ShoppingBag size={17} />Mon panier ({count})</span>
                <ArrowUpRight size={17} />
              </button>
              {settings.assistantEnabled && (
                <button
                  type="button"
                  onClick={() => { setMenu(false); setChatOpen(true) }}
                  className="w-full flex items-center justify-between min-h-12 font-semibold border-b border-line text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5"><AgossiAvatar size={26} />Discuter avec Agossi</span>
                  <ArrowUpRight size={17} />
                </button>
              )}
              <Link to="/admin" className="flex items-center justify-between min-h-12 font-semibold text-muted border-b border-line" onClick={() => setMenu(false)}>
                Accès<ArrowUpRight size={17} />
              </Link>
            </div>

            {(facebook || instagram || tiktok || youtube) && (
              <div className="space-y-1 text-muted">
                <p className="font-bold text-ink text-sm pb-1">Suivre l’atelier</p>
                {facebook && <a className="flex items-center gap-3 min-h-11 underline underline-offset-4 hover:text-terracotta" href={facebook} target="_blank" rel="noopener noreferrer"><FacebookIcon size={17} />Facebook</a>}
                {instagram && <a className="flex items-center gap-3 min-h-11 underline underline-offset-4 hover:text-terracotta" href={instagram} target="_blank" rel="noopener noreferrer"><InstagramIcon size={17} />Instagram</a>}
                {tiktok && <a className="flex items-center gap-3 min-h-11 underline underline-offset-4 hover:text-terracotta" href={tiktok} target="_blank" rel="noopener noreferrer"><Music2 size={17} />TikTok</a>}
                {youtube && <a className="flex items-center gap-3 min-h-11 underline underline-offset-4 hover:text-terracotta" href={youtube} target="_blank" rel="noopener noreferrer"><YoutubeIcon size={17} />YouTube</a>}
              </div>
            )}
          </div>
        </div>
        </ModalPortal>
      )}
    </div>
  )
}
