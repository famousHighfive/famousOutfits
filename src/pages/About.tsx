import { MessageCircle, Music2, Sparkles } from 'lucide-react'
import { InstagramIcon, YoutubeIcon } from '../components/BrandIcons'
import { useSettings } from '../components/SettingsContext'
import { usePageMeta } from '../lib/meta'
import { safeExternalUrl, theme, waLink } from '../theme'

export default function About() {
  usePageMeta('À propos — FamousOutfits', {
    description: 'Présentation et contacts de FASSINOU Mechide Georgine Agossa, styliste modéliste en formation.',
  })
  const { settings } = useSettings()
  const instagram = safeExternalUrl(settings.instagram)
  const tiktok = safeExternalUrl(settings.tiktok)
  const youtube = safeExternalUrl(settings.youtube)
  const hasWhatsapp = settings.whatsapp.replace(/[^0-9]/g, '').length > 0

  return (
    <div className="py-6 sm:py-10 max-w-3xl mx-auto space-y-6 animate-fade-up">
      <div className="relative image-zoom">
        <img
          src={theme.brand.heroPhoto}
          alt={theme.brand.designer}
          decoding="async"
          className="w-full h-96 sm:h-[480px] object-cover object-top rounded-[28px] bg-black"
        />
        <span className="absolute bottom-4 left-4 chip bg-surface/92 text-terracotta">
          <Sparkles size={14} />L’atelier FamousOutfits
        </span>
      </div>
      <div>
        <p className="chip bg-cream text-terracotta">À propos</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold mt-3">{theme.brand.designer}</h1>
        <p className="text-terracotta font-semibold mt-2">{theme.brand.role}</p>
      </div>
      <p className="text-muted leading-relaxed text-base whitespace-pre-wrap">
        {settings.about || 'Étudiante styliste en pleine formation, je mets ma passion à votre service pour confectionner des modèles selon vos envies.'}
      </p>
      {(hasWhatsapp || instagram || tiktok || youtube) && (
        <div className="card p-5 sm:p-6 bg-cream border-0">
          <h2 className="font-display text-3xl font-bold">Me contacter</h2>
          <p className="text-sm text-muted mt-1">Un échange simple pour parler de votre projet.</p>
          <div className="grid sm:grid-cols-2 gap-2.5 mt-4">
            {hasWhatsapp && (
              <a className="btn btn-wa" href={waLink(settings.whatsapp, 'Bonjour FamousOutfits !')} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={17} />WhatsApp
              </a>
            )}
            {instagram && (
              <a className="btn btn-outline" href={instagram} target="_blank" rel="noopener noreferrer">
                <InstagramIcon size={17} />Instagram
              </a>
            )}
            {tiktok && (
              <a className="btn btn-outline" href={tiktok} target="_blank" rel="noopener noreferrer">
                <Music2 size={17} />TikTok
              </a>
            )}
            {youtube && (
              <a className="btn btn-outline" href={youtube} target="_blank" rel="noopener noreferrer">
                <YoutubeIcon size={17} />YouTube
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
