import { ArrowRight, Heart } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import ContactModal from '../components/ContactModal'
import { useSettings } from '../components/SettingsContext'
import { useTheme } from '../components/ThemeProvider'
import { usePageMeta } from '../lib/meta'
import { theme, waLink } from '../theme'

const UNIVERSE_CARDS = [
  {
    to: '/collection',
    title: 'Collection',
    text: 'Des tenues confectionnées avec soin pour toutes les silhouettes.',
  },
  {
    to: '/realisations',
    title: 'Réalisations',
    text: 'Les modèles cousus pour mes clientes, de l’inspiration au résultat.',
  },
  {
    to: '/videos',
    title: 'Vidéos',
    text: 'Comment porter mes créations, choisir un tissu et prendre vos mesures.',
  },
]

const MEASURE_STEPS = [
  {
    title: 'Recevez la fiche',
    mobileTitle: 'Recevez la fiche de mesures',
    text: 'Par lien, image ou PDF.',
  },
  {
    title: 'Passez chez un tailleur proche',
    mobileTitle: 'Passez chez un tailleur proche',
    text: 'Il relève les mesures inscrites sur la fiche.',
  },
  {
    title: 'Renvoyez-les-moi',
    mobileTitle: 'Renvoyez-moi les mesures',
    text: 'Par WhatsApp ou un autre canal, et je lance la confection.',
  },
]

export default function Home() {
  usePageMeta('FamousOutfits — Des tenues faites pour vous', {
    description: 'Styliste modéliste à Cotonou : tenues sur mesure, créations clientes, tutos vidéo et prise de mesures à distance.',
  })
  const { settings } = useSettings()
  const { mode } = useTheme()
  const [contactOpen, setContactOpen] = useState(false)
  const hasWhatsapp = settings.whatsapp.replace(/[^0-9]/g, '').length > 0

  const measureCta = hasWhatsapp ? (
    <a
      className="btn btn-on-contrast text-sm w-full md:w-auto"
      href={waLink(settings.whatsapp, 'Bonjour Mechide ! Je souhaite obtenir ma fiche de mesures pour une confection.')}
      target="_blank"
      rel="noopener noreferrer"
    >
      Demander ma fiche
    </a>
  ) : (
    <button type="button" onClick={() => setContactOpen(true)} className="btn btn-on-contrast text-sm w-full md:w-auto">
      Demander ma fiche
    </button>
  )

  return (
    <div className="space-y-16 sm:space-y-20">
      {/* =====================================================================
          HERO (texte + portrait en arche, la photo ne recouvre aucun texte)
          ===================================================================== */}
      <section className="page-wrap pt-4 md:pt-12 grid md:grid-cols-[1.15fr_0.85fr] items-center gap-6 md:gap-12">
        <div className="order-2 md:order-1">
          <p className="hidden md:flex items-center gap-2 text-sm font-bold text-terracotta mb-5">
            {mode === 'mechide' && <Heart size={14} className="fill-terracotta" aria-hidden="true" />}
            Atelier de couture · Cotonou et à distance
          </p>
          <h1 className="font-display font-medium leading-[1.04] text-[2.5rem] md:text-[clamp(3rem,5.5vw,5rem)]">
            Des tenues cousues <span className="whitespace-nowrap">pour <em className="text-terracotta">vous</em></span>
          </h1>
          <p className="text-[15px] md:text-lg text-muted leading-relaxed mt-3 md:mt-6 max-w-lg">
            <span className="md:hidden">Des modèles pensés avec passion par Mechide, à Cotonou et à distance.</span>
            <span className="hidden md:inline">Créez votre propre style avec des modèles pensés avec passion par Mechide pour révéler votre beauté.</span>
          </p>
          <div className="flex flex-col md:flex-row gap-3 mt-5 md:mt-8">
            <Link to="/collection" className="btn btn-primary text-sm">Voir mes tenues</Link>
            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="btn btn-outline !bg-transparent !border-ink hover:!border-terracotta text-sm"
            >
              Me contacter
            </button>
          </div>
        </div>

        <div className="hero-arch order-1 md:order-2 w-full animate-fade-up">
          <img src={theme.brand.heroPhoto} alt={theme.brand.designer} fetchPriority="high" decoding="async" />
        </div>
      </section>

      {/* =====================================================================
          MON UNIVERS (desktop : 3 colonnes / mobile : liste de liens)
          ===================================================================== */}
      <section className="page-wrap animate-fade-up">
        <h2 className="font-display text-3xl md:text-[2.75rem] font-medium leading-tight mb-2 md:mb-7">Mon univers</h2>

        <div className="grid md:grid-cols-3 md:gap-7">
          {UNIVERSE_CARDS.map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className="group flex items-center justify-between min-h-13 border-b border-line md:block md:border-b-0 md:border-t md:border-ink md:pt-5"
            >
              <h3 className="text-sm font-bold md:font-display md:text-3xl md:font-semibold">{card.title}</h3>
              <p className="hidden md:block text-[15px] text-muted mt-2 leading-relaxed">{card.text}</p>
              <span className="inline-flex items-center gap-1.5 text-sm font-bold md:text-terracotta md:mt-3">
                <span className="hidden md:inline">Découvrir</span>
                <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* =====================================================================
          MESURES À DISTANCE (bloc large à angles droits, séparé du pied de page)
          ===================================================================== */}
      <section className="page-wrap animate-fade-up">
        <div className="surface-contrast px-6 py-9 md:p-12 lg:p-14 grid md:grid-cols-2 gap-5 md:gap-14">
          <div>
            <h2 className="font-display text-3xl md:text-[2.75rem] font-medium leading-[1.08] text-balance">
              <span className="md:hidden">Je couds à votre taille, même à distance</span>
              <span className="hidden md:inline">Sans nous rencontrer, je couds à votre taille</span>
            </h2>
            <p className="hidden md:block text-[15px] opacity-85 leading-relaxed mt-5">
              Loin de Cotonou ou pressée ? Demandez votre fiche de mesures.
            </p>
            <div className="hidden md:block mt-5">{measureCta}</div>
          </div>

          <ol className="space-y-2.5 md:space-y-0 md:divide-y md:divide-white/25">
            {MEASURE_STEPS.map((step, index) => (
              <li key={step.title} className="md:py-4.5 md:first:pt-2 md:last:pb-0">
                <p className="text-sm opacity-85 md:hidden">{index + 1}. {step.mobileTitle}</p>
                <h3 className="hidden md:block text-[15px] font-bold">{index + 1}. {step.title}</h3>
                <p className="hidden md:block text-[15px] opacity-85 leading-relaxed mt-1">{step.text}</p>
              </li>
            ))}
          </ol>

          <div className="md:hidden">{measureCta}</div>
        </div>
      </section>

      {contactOpen && <ContactModal onClose={() => setContactOpen(false)} />}
    </div>
  )
}
