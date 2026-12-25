import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { QRCodeCanvas } from 'qrcode.react'
import { ArrowLeft, ArrowRight, Check, Copy, Download, ExternalLink, Maximize2, Play, QrCode, Share2, X } from 'lucide-react'
import { store } from '../lib/store'
import { getVideoEmbedUrl, videoProvider } from '../lib/video'
import { waLink } from '../theme'

function QrCard({ value, title }: { value: string; title: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)
  const download = () => {
    const canvas = box.current?.querySelector('canvas')
    if (!canvas) return
    const anchor = document.createElement('a')
    anchor.href = canvas.toDataURL('image/png')
    anchor.download = `famousoutfits-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-qr.png`
    anchor.click()
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { /* copie non disponible */ }
  }
  return (
    <div className="text-center space-y-4">
      <div ref={box} className="inline-block p-3 bg-white border border-stone-200 rounded-2xl"><QRCodeCanvas value={value} size={170} level="M" includeMargin /></div>
      <p className="text-xs text-muted">Scannez ce QR pour ouvrir la page de la vidéo.</p>
      <div className="grid grid-cols-2 gap-2"><button className="btn btn-outline !px-2 text-sm" onClick={download}><Download size={15} />Télécharger le QR</button><button className="btn btn-outline !px-2 text-sm" onClick={copy}>{copied ? <><Check size={15} />Copié</> : <><Copy size={15} />Copier le lien</>}</button></div>
    </div>
  )
}

export function VideosList() {
  const videos = store.videos
  const covers = ['/images/hero.jpg', '/images/top-wax.jpg', '/images/creation-2.jpg']
  return (
    <div className="py-6 sm:py-10 space-y-6 animate-fade-up">
      <div><p className="chip bg-cream text-terracotta"><Play size={14} />Démonstrations</p><h1 className="font-display text-5xl font-semibold mt-3">Les coulisses de l’atelier</h1><p className="text-muted text-sm mt-2 max-w-xl leading-relaxed">Des gestes, des coupes et des idées à découvrir en vidéo. Cliquez pour ouvrir la vidéo directement sur sa plateforme.</p></div>
      {videos.length === 0 ? <div className="card p-8 text-center"><Play className="mx-auto text-terracotta" size={32} /><h2 className="font-display text-2xl font-bold mt-3">Les vidéos arrivent bientôt</h2></div> : <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{videos.map((video, index) => <article key={video.id} className="card image-zoom hover-lift group">
        <a href={video.url} target="_blank" rel="noreferrer" className="block relative" aria-label={`Regarder ${video.title} en plein écran`}><div className="h-48 overflow-hidden bg-ink"><img src={covers[index % covers.length]} alt="" className="w-full h-full object-cover opacity-80" /><span className="absolute inset-0 grid place-items-center"><span className="w-14 h-14 rounded-full bg-white/90 text-terracotta grid place-items-center shadow-lg group-hover:scale-110 transition-transform"><Play size={23} fill="currentColor" /></span></span></div><div className="p-5"><p className="text-xs font-bold uppercase tracking-wider text-terracotta">{videoProvider(video.url)}</p><h2 className="font-display text-2xl font-bold mt-2 leading-tight">{video.title}</h2><p className="text-sm text-muted mt-2 line-clamp-2">{video.description}</p><span className="inline-flex items-center gap-1 text-sm font-bold text-terracotta mt-4">Regarder en plein écran<ArrowRight size={15} /></span></div></a>
        <div className="flex items-center justify-between gap-2 min-h-11 px-5 border-t border-[#E9DDE2] text-xs font-semibold"><Link to={`/videos/${video.slug}`} className="text-muted hover:text-terracotta inline-flex items-center gap-1.5"><QrCode size={14} />Page & QR</Link><a href={video.url} target="_blank" rel="noreferrer" className="text-terracotta inline-flex items-center gap-1.5"><ExternalLink size={14} />Lien direct</a></div>
      </article>)}</div>}
    </div>
  )
}

export function VideoDetail() {
  const { slug } = useParams()
  const video = store.allVideos.find((item) => item.slug === slug && item.published)
  const playerRef = useRef<HTMLDivElement>(null)
  const [qrOpen, setQrOpen] = useState(false)
  const [shared, setShared] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  if (!video) return <div className="min-h-screen bg-ink text-white flex items-center justify-center p-6 text-center"><div><Play size={40} className="mx-auto text-rose" /><h1 className="font-display text-4xl font-bold mt-4">Vidéo introuvable</h1><Link to="/videos" className="btn bg-white text-ink mt-5">Retour aux vidéos</Link></div></div>

  const embed = getVideoEmbedUrl(video.url)
  const url = window.location.href
  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: video.title, text: video.description, url }); return } catch { /* annulation */ }
    }
    try { await navigator.clipboard.writeText(url); setShared(true); setTimeout(() => setShared(false), 1800) } catch { /* repli WhatsApp */ }
  }
  const enterFullscreen = async () => {
    try {
      if (playerRef.current?.requestFullscreen) await playerRef.current.requestFullscreen()
      else window.open(video.url, '_blank', 'noopener,noreferrer')
    } catch { window.open(video.url, '_blank', 'noopener,noreferrer') }
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <header className="min-h-16 bg-[#261C25] px-3 sm:px-5 py-2 flex items-center gap-2 shrink-0">
        <Link to="/videos" aria-label="Retour aux vidéos" className="w-10 h-10 grid place-items-center rounded-full hover:bg-white/10 shrink-0"><ArrowLeft size={20} /></Link>
        <div className="flex-1 min-w-0"><p className="text-[10px] uppercase tracking-wider text-rose font-bold">{videoProvider(video.url)}</p><h1 className="font-display text-xl sm:text-2xl font-semibold truncate">{video.title}</h1></div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button onClick={share} aria-label="Partager la vidéo" className="w-10 h-10 grid place-items-center rounded-full hover:bg-white/10">{shared ? <Check size={18} /> : <Share2 size={18} />}</button>
          <button onClick={() => setQrOpen(true)} aria-label="Afficher le QR code" className="w-10 h-10 grid place-items-center rounded-full hover:bg-white/10"><QrCode size={18} /></button>
          <a href={video.url} target="_blank" rel="noreferrer" aria-label={`Ouvrir sur ${videoProvider(video.url)}`} className="w-10 h-10 grid place-items-center rounded-full hover:bg-white/10"><ExternalLink size={18} /></a>
          <button onClick={() => void enterFullscreen()} aria-label={fullscreen ? 'Quitter le plein écran' : 'Passer en plein écran'} className="w-10 h-10 grid place-items-center rounded-full hover:bg-white/10">{fullscreen ? <X size={19} /> : <Maximize2 size={18} />}</button>
        </div>
      </header>
      <div ref={playerRef} className="relative flex-1 min-h-[360px] bg-black overflow-hidden">
        {embed ? <iframe key={embed} className="absolute inset-0 w-full h-full" src={embed} title={video.title} referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen /> : <div className="absolute inset-0 grid place-items-center p-6 text-center"><div><span className="w-20 h-20 rounded-full bg-white/10 text-rose grid place-items-center mx-auto"><Play size={32} fill="currentColor" /></span><h2 className="font-display text-3xl font-bold mt-5">{video.title}</h2><p className="text-sm text-stone-300 mt-2 max-w-sm">Ce format ne peut pas être intégré directement. Ouvrez la vidéo sur {videoProvider(video.url)}.</p><a href={video.url} target="_blank" rel="noreferrer" className="btn bg-white text-ink mt-5">Ouvrir la vidéo<ExternalLink size={16} /></a></div></div>}
        <div className="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2 pointer-events-none"><p className="text-xs text-white/80 bg-black/60 backdrop-blur px-3 py-2 rounded-xl max-w-md pointer-events-auto">{video.description}</p><div className="flex gap-2 pointer-events-auto"><a href={video.url} target="_blank" rel="noreferrer" className="btn bg-white text-ink !min-h-10 !py-2 !px-3 text-xs">Ouvrir en plein écran<ExternalLink size={14} /></a><a href={waLink(store.settings.whatsapp, `Bonjour ! Je découvre la vidéo ${video.title} : ${url}`)} target="_blank" rel="noreferrer" className="btn btn-wa !min-h-10 !py-2 !px-3 text-xs"><Share2 size={14} />WhatsApp</a></div></div>
      </div>
      {qrOpen && <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm grid place-items-center p-4" onClick={() => setQrOpen(false)}><div className="bg-ivory text-ink rounded-3xl p-5 w-full max-w-sm relative animate-fade-up" onClick={(event) => event.stopPropagation()}><button className="absolute top-3 right-3 w-10 h-10 grid place-items-center rounded-full hover:bg-cream" aria-label="Fermer le QR code" onClick={() => setQrOpen(false)}><X size={19} /></button><h2 className="font-display text-3xl font-bold mb-4 pr-8">Partager la vidéo</h2><QrCard value={url} title={video.slug} /></div></div>}
    </div>
  )
}
