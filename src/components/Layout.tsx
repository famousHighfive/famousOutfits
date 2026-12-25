import { ArrowUpRight, Heart, House, Menu, MessageCircle, Music2, Play, Shirt, Sparkles, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { safeExternalUrl, theme, waLink } from '../theme'
import AgossiAvatar from './AgossiAvatar'
import { InstagramIcon, YoutubeIcon } from './BrandIcons'
import { useSettings } from './SettingsContext'
import { useTheme } from './ThemeProvider'
import { ThemePickerGrid, ThemeToggleCompact } from './ThemeToggle'

const AgossiChatDrawer = lazy(() => import('./AgossiChat'))

const NAV = [
  { to: '/', label: 'Accueil', icon: House },
  { to: '/collection', label: 'Collection', icon: Shirt },
  { to: '/realisations', label: 'Réalisations', icon: Sparkles },
  { to: '/videos', label: 'Vidéos', icon: Play },
]

export default function Layout({ children }: { children: ReactNode }) {
  const [menu, setMenu] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const { settings } = useSettings()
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

  if (isMeasure || isAdminPage || isVideoPlayer) return <>{children}</>

  const instagram = safeExternalUrl(settings.instagram)
  const tiktok = safeExternalUrl(settings.tiktok)
  const youtube = safeExternalUrl(settings.youtube)
  const hasWhatsapp = settings.whatsapp.replace(/[^0-9]/g, '').length > 0

  return (
    <div className="relative z-10 min-h-screen flex flex-col pb-24">
      <header className="sticky top-0 z-40 surface-header backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2.5 min-w-0" aria-label="FamousOutfits — accueil">
            <span className="chat-bubble-user w-9 h-9 rounded-full bg-terracotta text-white grid place-items-center font-display text-xl font-bold shadow-sm shrink-0">
              {mode === 'mechide' ? <Heart size={18} className="fill-white" /> : 'F'}
            </span>
            <span className="font-display font-bold text-2xl tracking-tight truncate">
              Famous<span className="text-terracotta italic">Outfits</span>
            </span>
          </Link>

          <div className="flex items-center gap-1.5 shrink-0">
            <ThemeToggleCompact />
            {hasWhatsapp && (
              <div className="hidden md:block">
                <a
                  href={waLink(settings.whatsapp, 'Bonjour FamousOutfits !')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline !py-2 !px-4 text-xs"
                >
                  <MessageCircle size={15} />
                  Atelier
                </a>
              </div>
            )}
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

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6">{children}</main>

      <footer className="bg-cream border-t border-line mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 text-sm text-muted space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="font-display text-2xl font-bold text-ink">{theme.brand.designer}</p>
              <p className="mt-1">{theme.brand.role} · {theme.brand.tagline}</p>
            </div>
            {mode === 'mechide' && (
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta">
                <Heart size={13} className="fill-terracotta" />
                Édition Mechide — Rose d’amour
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2">
            {instagram && (
              <a className="inline-flex items-center gap-1.5 min-h-11 underline underline-offset-4 hover:text-terracotta" href={instagram} target="_blank" rel="noopener noreferrer">
                <InstagramIcon size={15} />Instagram
              </a>
            )}
            {tiktok && (
              <a className="inline-flex items-center gap-1.5 min-h-11 underline underline-offset-4 hover:text-terracotta" href={tiktok} target="_blank" rel="noopener noreferrer">
                <Music2 size={15} />TikTok
              </a>
            )}
            {youtube && (
              <a className="inline-flex items-center gap-1.5 min-h-11 underline underline-offset-4 hover:text-terracotta" href={youtube} target="_blank" rel="noopener noreferrer">
                <YoutubeIcon size={15} />YouTube
              </a>
            )}
            <Link className="inline-flex items-center gap-1.5 min-h-11 underline underline-offset-4 hover:text-terracotta" to="/a-propos">
              À propos<ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </footer>

      {/* Bouton flottant discret pour discuter avec Agossi */}
      {settings.assistantEnabled && !chatOpen && (
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          aria-label="Ouvrir le chat avec Agossi, l’assistante de Mechide"
          className="fixed right-4 bottom-24 z-40 group flex items-center gap-2.5 bg-surface border border-line rounded-full pl-1.5 pr-4 py-1.5 shadow-xl hover:border-terracotta hover:-translate-y-0.5 transition cursor-pointer"
        >
          <AgossiAvatar size={40} />
          <span className="text-left leading-tight">
            <span className="block text-xs font-extrabold text-ink">Agossi</span>
            <span className="block text-[10px] font-semibold text-terracotta">Poser une question</span>
          </span>
        </button>
      )}

      {chatOpen && (
        <Suspense fallback={null}>
          <AgossiChatDrawer onClose={() => setChatOpen(false)} />
        </Suspense>
      )}

      <nav className="fixed bottom-0 inset-x-0 z-40 surface-nav backdrop-blur-xl pb-[env(safe-area-inset-bottom)]" aria-label="Navigation principale">
        <div className="max-w-3xl mx-auto grid grid-cols-4">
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

      {menu && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs"
          onClick={() => setMenu(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navigation"
        >
          <div
            className="absolute right-0 top-0 h-full w-[min(90vw,350px)] bg-ivory p-6 shadow-2xl overflow-y-auto space-y-6 animate-fade-up"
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
                À propos<ArrowUpRight size={17} />
              </Link>
              {settings.assistantEnabled && (
                <button
                  type="button"
                  onClick={() => { setMenu(false); setChatOpen(true) }}
                  className="w-full flex items-center justify-between min-h-12 font-semibold border-b border-line text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <AgossiAvatar size={26} />
                    Discuter avec Agossi
                  </span>
                  <ArrowUpRight size={17} />
                </button>
              )}
              <Link to="/admin" className="flex items-center justify-between min-h-12 font-semibold text-muted border-b border-line" onClick={() => setMenu(false)}>
                Espace administratrice<ArrowUpRight size={17} />
              </Link>
            </div>

            {(instagram || tiktok || youtube) && (
              <div className="space-y-1 text-muted">
                <p className="font-bold text-ink text-sm pb-1">Suivre l’atelier</p>
                {instagram && (
                  <a className="flex items-center gap-3 min-h-11 underline underline-offset-4 hover:text-terracotta" href={instagram} target="_blank" rel="noopener noreferrer">
                    <InstagramIcon size={17} />Instagram
                  </a>
                )}
                {tiktok && (
                  <a className="flex items-center gap-3 min-h-11 underline underline-offset-4 hover:text-terracotta" href={tiktok} target="_blank" rel="noopener noreferrer">
                    <Music2 size={17} />TikTok
                  </a>
                )}
                {youtube && (
                  <a className="flex items-center gap-3 min-h-11 underline underline-offset-4 hover:text-terracotta" href={youtube} target="_blank" rel="noopener noreferrer">
                    <YoutubeIcon size={17} />YouTube
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
