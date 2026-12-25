import { MessageCircle, Music2, Sparkles } from 'lucide-react'
import { InstagramIcon, YoutubeIcon } from '../components/BrandIcons'
import { store } from '../lib/store'
import { theme, waLink } from '../theme'

export default function About() {
  const s = store.settings
  return (
    <div className="py-6 sm:py-10 space-y-6 animate-fade-up">
      <div className="relative image-zoom"><img src="/images/portrait.jpg" alt="Portrait provisoire de la styliste" className="w-full h-96 sm:h-[480px] object-cover rounded-[28px]" /><span className="absolute bottom-4 left-4 chip bg-white/90 text-terracotta"><Sparkles size={14} />L’atelier FamousOutfits</span></div>
      <div><p className="chip bg-cream text-terracotta">À propos</p><h1 className="font-display text-4xl sm:text-5xl font-semibold mt-3">{theme.brand.designer}</h1><p className="text-terracotta font-semibold mt-2">{theme.brand.role}</p></div>
      <p className="text-muted leading-relaxed text-base">{s.about}</p>
      <div className="card p-5 sm:p-6 bg-cream border-0"><h2 className="font-display text-3xl font-bold">Me contacter</h2><p className="text-sm text-muted mt-1">Un échange simple pour parler de votre projet.</p><div className="grid sm:grid-cols-2 gap-2 mt-4"><a className="btn btn-wa" href={waLink(s.whatsapp, 'Bonjour FamousOutfits !')} target="_blank" rel="noreferrer"><MessageCircle size={17} />WhatsApp</a><a className="btn btn-outline" href={s.instagram} target="_blank" rel="noreferrer"><InstagramIcon size={17} />Instagram</a><a className="btn btn-outline" href={s.tiktok} target="_blank" rel="noreferrer"><Music2 size={17} />TikTok</a><a className="btn btn-outline" href={s.youtube} target="_blank" rel="noreferrer"><YoutubeIcon size={17} />YouTube</a></div><p className="text-xs text-muted mt-4">Numéros et liens sociaux provisoires — modifiables dans l’espace admin.</p></div>
    </div>
  )
}
