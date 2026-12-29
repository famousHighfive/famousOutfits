import { useState } from 'react'
import ContactModal from '../components/ContactModal'
import { useSettings } from '../components/SettingsContext'
import { usePageMeta } from '../lib/meta'
import { theme } from '../theme'

export default function About() {
  usePageMeta('À propos de Mechide — FamousOutfits', {
    description: 'Découvrez le parcours professionnel et les engagements sociaux de FASSINOU Mechide Georgine Agossi.',
  })
  const { settings } = useSettings()
  const [contactOpen, setContactOpen] = useState(false)

  const proText = settings.proJourney.trim()
  const socialText = settings.socialJourney.trim()
  const socialLines = socialText
    .split('\n')
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean)

  return (
    <div className="page-wrap pt-4 md:pt-10 space-y-10 md:space-y-12 animate-fade-up">
      {/* Portrait et présentation */}
      <section className="grid md:grid-cols-[minmax(0,0.36fr)_minmax(0,0.64fr)] items-center gap-6 md:gap-12">
        <div className="portrait-frame">
          <img src={theme.brand.heroPhoto} alt={theme.brand.designer} fetchPriority="high" decoding="async" />
        </div>

        <div>
          <p className="text-sm font-bold text-terracotta">Fondatrice de FamousOutfits</p>
          <h1 className="font-display font-medium leading-[1.06] text-4xl md:text-[clamp(2.75rem,4.6vw,4.25rem)] mt-3">
            {theme.brand.designer}
          </h1>
          <p className="font-bold text-[15px] mt-4">{theme.brand.role}</p>
          <h2 className="font-display text-2xl md:text-3xl font-medium italic text-terracotta mt-5">
            La passion de créer pour vous
          </h2>
          <p className="text-muted text-[15px] md:text-base leading-relaxed whitespace-pre-wrap mt-2 max-w-3xl">
            {settings.about || 'Présentation bientôt disponible.'}
          </p>
          <div className="mt-6">
            <button
              type="button"
              id="contact"
              onClick={() => setContactOpen(true)}
              className="btn btn-primary text-sm w-full md:w-auto"
            >
              Prendre rendez-vous avec moi
            </button>
          </div>
        </div>
      </section>

      {/* Parcours et engagements (textes gérés depuis les réglages) */}
      {(proText || socialLines.length > 0) && (
        <section className="grid md:grid-cols-2 gap-8">
          <div className="border-t border-ink pt-5">
            <h2 className="font-display text-3xl font-semibold">Mon parcours</h2>
            <p className="text-[15px] text-muted leading-relaxed whitespace-pre-wrap mt-2">
              {proText || 'À compléter depuis les réglages.'}
            </p>
          </div>

          <div className="border-t border-ink pt-5">
            <h2 className="font-display text-3xl font-semibold">Mes engagements</h2>
            {socialLines.length > 0 ? (
              <ul className="space-y-1.5 text-[15px] text-muted leading-relaxed mt-2">
                {socialLines.map((line, index) => <li key={index}>{line}</li>)}
              </ul>
            ) : (
              <p className="text-[15px] text-muted mt-2">À compléter depuis les réglages.</p>
            )}
          </div>
        </section>
      )}

      {/* Appel à l'action bas de page */}
      <section className="card p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <h2 className="font-display text-3xl font-semibold leading-tight">Envie d’une tenue rien que pour vous ?</h2>
          <p className="text-[15px] text-muted mt-1.5">Discutons ensemble de votre modèle, de votre tissu ou de vos mesures.</p>
        </div>
        <button type="button" onClick={() => setContactOpen(true)} className="btn btn-primary text-sm shrink-0">
          Prendre rendez-vous avec moi
        </button>
      </section>

      {contactOpen && <ContactModal onClose={() => setContactOpen(false)} />}
    </div>
  )
}
