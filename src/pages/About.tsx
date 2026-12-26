import { CalendarCheck, Heart, Scissors, Sparkles } from 'lucide-react'
import { useState } from 'react'
import ContactModal from '../components/ContactModal'
import { useSettings } from '../components/SettingsContext'
import { usePageMeta } from '../lib/meta'
import { DEFAULT_SOCIAL_JOURNEY } from '../lib/store'
import { theme } from '../theme'

export default function About() {
  usePageMeta('À propos de Mechide — FamousOutfits', {
    description: 'Découvrez le parcours professionnel et les engagements sociaux de FASSINOU Mechide Georgine Agossa.',
  })
  const { settings } = useSettings()
  const [contactOpen, setContactOpen] = useState(false)

  const proText =
    settings.proJourney.trim() ||
    'Étudiante styliste modéliste en pleine formation, elle met sa créativité et sa rigueur au service de chaque cliente pour concevoir des tenues uniques (robes, hauts, bomba, agavo, ensembles et accessoires).'
  const socialText = settings.socialJourney.trim() || DEFAULT_SOCIAL_JOURNEY

  return (
    <div className="animate-fade-up">
      {/* Grand hero portrait en arrière-plan */}
      <section className="relative min-h-[72vh] sm:min-h-[82vh] flex items-end overflow-hidden bg-black">
        <img
          src={theme.brand.heroPhoto}
          alt={theme.brand.designer}
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover object-top"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/35 to-black/15"
          aria-hidden="true"
        />
        <div className="relative z-10 max-w-5xl w-full mx-auto px-4 sm:px-6 pb-10 sm:pb-16 pt-28 text-white space-y-4">
          <p className="chip bg-white/15 text-rose backdrop-blur-xs border border-white/25">
            <Sparkles size={13} />Fondatrice · FamousOutfits
          </p>
          <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-semibold leading-[0.98] max-w-3xl">
            {theme.brand.designer}
          </h1>
          <p className="text-base sm:text-lg text-white/85 font-medium">{theme.brand.role}</p>
          <div className="pt-2">
            <button
              type="button"
              id="contact"
              onClick={() => setContactOpen(true)}
              className="btn btn-primary text-sm sm:text-base !px-6"
            >
              <CalendarCheck size={18} />
              Prendre rendez-vous avec moi
            </button>
          </div>
        </div>
      </section>

      {/* À propos */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-4">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-terracotta">À propos</p>
        <h2 className="font-display text-4xl sm:text-5xl font-semibold">La passion de créer pour vous</h2>
        <p className="text-muted text-base sm:text-lg leading-relaxed whitespace-pre-wrap">
          {settings.about ||
            'Étudiante styliste en pleine formation, je mets ma passion à votre service. Je vous confectionne de magnifiques modèles selon vos envies et vos mesures, que vous soyez près de moi ou à distance.'}
        </p>
      </section>

      {/* Deux blocs séparés par une ligne */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-12">
        <div className="card p-6 sm:p-10 grid md:grid-cols-[1fr_auto_1fr] gap-8 items-start">
          {/* Parcours professionnel */}
          <div className="space-y-4">
            <span className="w-12 h-12 rounded-2xl bg-cream text-terracotta grid place-items-center">
              <Scissors size={22} />
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold">Parcours professionnel</h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed whitespace-pre-wrap">
              {proText}
            </p>
          </div>

          {/* Ligne de séparation */}
          <div className="h-px w-full md:h-full md:w-px bg-line self-stretch" aria-hidden="true" />

          {/* Engagements & expériences sociales */}
          <div className="space-y-4">
            <span className="w-12 h-12 rounded-2xl bg-cream text-terracotta grid place-items-center">
              <Heart size={22} />
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold">Expériences sociales</h2>
            <ul className="space-y-3 text-sm sm:text-base text-muted leading-relaxed">
              {socialText
                .split('\n')
                .map((line) => line.replace(/^[-•*]\s*/, '').trim())
                .filter(Boolean)
                .map((line, index) => (
                  <li key={index} className="flex gap-2.5 items-start">
                    <span className="w-2 h-2 rounded-full bg-terracotta mt-2 shrink-0" aria-hidden="true" />
                    <span>{line}</span>
                  </li>
                ))}
            </ul>
          </div>
        </div>

        {/* Appel à l'action bas de page */}
        <div className="mt-10 card p-6 sm:p-8 bg-cream border-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-3xl font-bold">Envie d’une tenue rien que pour vous ?</h3>
            <p className="text-sm text-muted mt-1">Discutons ensemble de votre modèle, de votre tissu ou de vos mesures.</p>
          </div>
          <button
            type="button"
            onClick={() => setContactOpen(true)}
            className="btn btn-primary shrink-0"
          >
            <CalendarCheck size={17} />
            Prendre rendez-vous avec moi
          </button>
        </div>
      </section>

      {contactOpen && <ContactModal onClose={() => setContactOpen(false)} />}
    </div>
  )
}
