import { Mail, MessageCircle, Music2, Phone, X } from 'lucide-react'
import { useEffect } from 'react'
import { safeExternalUrl, waLink } from '../theme'
import { FacebookIcon, InstagramIcon } from './BrandIcons'
import ModalPortal from './ModalPortal'
import { useSettings } from './SettingsContext'

export default function ContactModal({ onClose }: { onClose: () => void }) {
  const { settings } = useSettings()

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const phoneDigits = settings.phone.replace(/[^0-9+]/g, '')
  const facebook = safeExternalUrl(settings.facebook)
  const instagram = safeExternalUrl(settings.instagram)
  const tiktok = safeExternalUrl(settings.tiktok)
  const hasWhatsapp = settings.whatsapp.replace(/[^0-9]/g, '').length > 0
  const hasEmail = settings.email.includes('@')

  const links = [
    phoneDigits && {
      label: 'Téléphone',
      sub: settings.phone,
      href: `tel:${phoneDigits}`,
      icon: Phone,
      external: false,
      accent: 'bg-[#1F1921] text-white',
    },
    hasWhatsapp && {
      label: 'WhatsApp',
      sub: 'Réponse rapide en message privé',
      href: waLink(settings.whatsapp, 'Bonjour Mechide ! Je souhaite prendre rendez-vous avec FamousOutfits.'),
      icon: MessageCircle,
      external: true,
      accent: 'bg-[#1DA851] text-white',
    },
    facebook && {
      label: 'Facebook',
      sub: 'Suivre et écrire sur Facebook',
      href: facebook,
      icon: FacebookIcon,
      external: true,
      accent: 'bg-[#1877F2] text-white',
    },
    instagram && {
      label: 'Instagram',
      sub: 'Voir les nouveautés & DM',
      href: instagram,
      icon: InstagramIcon,
      external: true,
      accent: 'bg-terracotta text-white',
    },
    tiktok && {
      label: 'TikTok',
      sub: 'Découvrir les vidéos & tutos',
      href: tiktok,
      icon: Music2,
      external: true,
      accent: 'bg-black text-white',
    },
    hasEmail && {
      label: 'Gmail / Email',
      sub: settings.email,
      href: `mailto:${encodeURIComponent(settings.email)}?subject=${encodeURIComponent('Rendez-vous FamousOutfits')}`,
      icon: Mail,
      external: false,
      accent: 'bg-[#EA4335] text-white',
    },
  ].filter(Boolean) as Array<{
    label: string; sub: string; href: string; icon: typeof Phone; external: boolean; accent: string
  }>

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[120] h-dvh w-full bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 box-border"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Prendre rendez-vous avec Mechide"
      >
        <div
          className="w-full max-w-md mx-auto max-h-[85dvh] overflow-y-auto bg-ivory border border-line rounded-[28px] p-5 sm:p-6 shadow-2xl space-y-5"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="chip bg-cream text-terracotta">Prendre rendez-vous</p>
              <h2 className="font-display text-3xl font-bold mt-2">Parlons de votre tenue</h2>
              <p className="text-xs text-muted mt-1">Choisissez le canal qui vous arrange le mieux.</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="w-11 h-11 rounded-full grid place-items-center hover:bg-cream cursor-pointer shrink-0 border border-line"
            >
              <X size={20} />
            </button>
          </div>

          {links.length === 0 ? (
            <p className="text-sm text-muted bg-cream p-4 rounded-2xl">
              Les coordonnées de contact seront ajoutées très bientôt.
            </p>
          ) : (
            <div className="grid gap-2.5">
              {links.map((item) => {
                const Icon = item.icon
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    target={item.external ? '_blank' : undefined}
                    rel={item.external ? 'noopener noreferrer' : undefined}
                    className="flex items-center gap-3.5 p-3 rounded-2xl bg-surface border border-line hover:border-terracotta transition min-h-14"
                  >
                    <span className={`w-11 h-11 rounded-full grid place-items-center shrink-0 ${item.accent}`}>
                      <Icon size={19} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-sm text-ink">{item.label}</p>
                      <p className="text-xs text-muted truncate">{item.sub}</p>
                    </div>
                  </a>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </ModalPortal>
  )
}
