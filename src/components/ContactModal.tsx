import { ArrowRight, X } from 'lucide-react'
import { useEffect } from 'react'
import { safeExternalUrl, waLink } from '../theme'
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
      external: false,
    },
    hasWhatsapp && {
      label: 'WhatsApp',
      sub: 'Réponse rapide en message privé',
      href: waLink(settings.whatsapp, 'Bonjour Mechide ! Je souhaite prendre rendez-vous avec FamousOutfits.'),
      external: true,
    },
    facebook && {
      label: 'Facebook',
      sub: 'Suivre et écrire sur Facebook',
      href: facebook,
      external: true,
    },
    instagram && {
      label: 'Instagram',
      sub: 'Voir les nouveautés et écrire en privé',
      href: instagram,
      external: true,
    },
    tiktok && {
      label: 'TikTok',
      sub: 'Découvrir les vidéos et tutos',
      href: tiktok,
      external: true,
    },
    hasEmail && {
      label: 'E-mail',
      sub: settings.email,
      href: `mailto:${encodeURIComponent(settings.email)}?subject=${encodeURIComponent('Rendez-vous FamousOutfits')}`,
      external: false,
    },
  ].filter(Boolean) as Array<{ label: string; sub: string; href: string; external: boolean }>

  return (
    <ModalPortal>
      {/* Mobile : panneau posé en bas de l'écran. À partir de sm : fenêtre centrée. */}
      <div
        className="fixed inset-0 z-[120] h-dvh w-full bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4 box-border"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Prendre rendez-vous avec Mechide"
      >
        <div
          className="w-full sm:max-w-md max-h-[88dvh] overflow-y-auto bg-ivory rounded-t-[24px] sm:rounded-[20px] px-5 pt-6 sm:p-7 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-5 shadow-2xl animate-fade-up"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-3xl font-medium leading-tight">Parlons de votre tenue</h2>
              <p className="text-sm text-muted mt-1">Choisissez le canal qui vous arrange.</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="w-11 h-11 -mt-1 -mr-2 rounded-full grid place-items-center hover:bg-cream cursor-pointer shrink-0"
            >
              <X size={20} />
            </button>
          </div>

          {links.length === 0 ? (
            <p className="text-sm text-muted bg-cream p-4 rounded-2xl mt-5">
              Les coordonnées de contact seront ajoutées très bientôt.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-line">
              {links.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target={item.external ? '_blank' : undefined}
                  rel={item.external ? 'noopener noreferrer' : undefined}
                  className="group flex items-center justify-between gap-4 py-3 min-h-14"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[15px] text-ink group-hover:text-terracotta transition-colors">{item.label}</p>
                    <p className="text-sm text-muted break-words">{item.sub}</p>
                  </div>
                  <ArrowRight
                    size={17}
                    className="shrink-0 text-terracotta group-hover:translate-x-1 transition-transform"
                    aria-hidden="true"
                  />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </ModalPortal>
  )
}
