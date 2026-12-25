import { NavLink, Link, useLocation } from 'react-router-dom'
import { useState, type ReactNode } from 'react'
import { House, Shirt, Sparkles, Play, Menu, X, Music2, MessageCircle, ArrowUpRight } from 'lucide-react'
import { InstagramIcon, YoutubeIcon } from './BrandIcons'
import { store } from '../lib/store'
import { theme } from '../theme'

const NAV = [
  { to: '/', label: 'Accueil', icon: House },
  { to: '/collection', label: 'Collection', icon: Shirt },
  { to: '/realisations', label: 'Réalisations', icon: Sparkles },
  { to: '/videos', label: 'Vidéos', icon: Play },
]

export default function Layout({ children }: { children: ReactNode }) {
  const [menu, setMenu] = useState(false)
  const s = store.settings
  const loc = useLocation()
  const isMeasure = loc.pathname.startsWith('/mesure')
  const isAdminPage = loc.pathname.startsWith('/admin')
  const isVideoPlayer = loc.pathname.startsWith('/videos/')

  if (isMeasure || isAdminPage || isVideoPlayer) return <>{children}</>

  return (
    <div className="min-h-screen flex flex-col pb-20">
      <header className="sticky top-0 z-40 bg-ivory/90 backdrop-blur-xl border-b border-[#E9DDE2]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5" aria-label="FamousOutfits — accueil">
            <span className="w-9 h-9 rounded-full bg-terracotta text-white grid place-items-center font-display text-xl font-bold shadow-sm">F</span>
            <span className="font-display font-bold text-2xl tracking-tight">Famous<span className="text-terracotta italic">Outfits</span></span>
          </Link>
          <div className="flex items-center gap-1">
            <div className="hidden sm:block"><a href={`https://wa.me/${s.whatsapp.replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer" className="btn btn-outline !min-h-10 !py-2 !px-4 text-xs"><MessageCircle size={15} />Parler à l’atelier</a></div>
            <button onClick={() => setMenu(true)} aria-label="Ouvrir le menu" className="w-11 h-11 -mr-2 grid place-items-center rounded-full hover:bg-cream transition"><Menu size={22} /></button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6">{children}</main>

      <footer className="bg-[#F8EEE9] border-t border-[#E9DDE2] mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 text-sm text-muted space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="font-display text-2xl font-bold text-ink">{theme.brand.designer}</p>
              <p className="mt-1">{theme.brand.role} · {theme.brand.tagline}</p>
            </div>
            <p className="text-xs italic max-w-md">Les contenus de démonstration sont à personnaliser par l’administratrice.</p>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2">
            <a className="inline-flex items-center gap-1.5 underline underline-offset-4 hover:text-terracotta" href={s.instagram} target="_blank" rel="noreferrer"><InstagramIcon size={15} />Instagram</a>
            <a className="inline-flex items-center gap-1.5 underline underline-offset-4 hover:text-terracotta" href={s.tiktok} target="_blank" rel="noreferrer"><Music2 size={15} />TikTok</a>
            <a className="inline-flex items-center gap-1.5 underline underline-offset-4 hover:text-terracotta" href={s.youtube} target="_blank" rel="noreferrer"><YoutubeIcon size={15} />YouTube</a>
            <Link className="inline-flex items-center gap-1.5 underline underline-offset-4 hover:text-terracotta" to="/a-propos">À propos<ArrowUpRight size={14} /></Link>
          </div>
        </div>
      </footer>

      <nav className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xl border-t border-[#E9DDE2] pb-[env(safe-area-inset-bottom)]" aria-label="Navigation principale">
        <div className="max-w-3xl mx-auto grid grid-cols-4">
          {NAV.map((n) => {
            const Icon = n.icon
            return (
              <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 h-[68px] text-[11px] font-bold transition-colors ${isActive ? 'text-terracotta' : 'text-stone-500 hover:text-ink'}`}>
                <Icon size={20} strokeWidth={1.8} />{n.label}
              </NavLink>
            )
          })}
        </div>
      </nav>

      {menu && (
        <div className="fixed inset-0 z-50 bg-[#261C25]/35 backdrop-blur-sm" onClick={() => setMenu(false)}>
          <div className="absolute right-0 top-0 h-full w-[min(88vw,340px)] bg-ivory p-6 shadow-2xl animate-fade-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-6">
              <span className="font-display font-bold text-2xl">Menu</span>
              <button onClick={() => setMenu(false)} className="w-11 h-11 grid place-items-center rounded-full hover:bg-cream" aria-label="Fermer le menu"><X size={21} /></button>
            </div>
            <div className="space-y-1">
              <Link to="/a-propos" className="flex items-center justify-between min-h-12 font-semibold border-b border-[#E9DDE2]" onClick={() => setMenu(false)}>À propos<ArrowUpRight size={17} /></Link>
              <Link to="/admin" className="flex items-center justify-between min-h-12 font-semibold text-muted border-b border-[#E9DDE2]" onClick={() => setMenu(false)}>Espace administratrice<ArrowUpRight size={17} /></Link>
            </div>
            <div className="pt-6 space-y-1 text-muted">
              <p className="font-bold text-ink text-sm pb-2">Suivre l’atelier</p>
              <a className="flex items-center gap-3 min-h-11 underline underline-offset-4" href={s.instagram} target="_blank" rel="noreferrer"><InstagramIcon size={17} />Instagram</a>
              <a className="flex items-center gap-3 min-h-11 underline underline-offset-4" href={s.tiktok} target="_blank" rel="noreferrer"><Music2 size={17} />TikTok</a>
              <a className="flex items-center gap-3 min-h-11 underline underline-offset-4" href={s.youtube} target="_blank" rel="noreferrer"><YoutubeIcon size={17} />YouTube</a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
