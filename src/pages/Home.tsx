import { ArrowRight, Check, Download, Heart, Images, MessageCircle, Play, Ruler, Scissors, Send, Shirt, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSettings } from '../components/SettingsContext'
import { useTheme } from '../components/ThemeProvider'
import { usePageMeta } from '../lib/meta'
import { theme, waLink } from '../theme'

const CARDS = [
  { to: '/collection', icon: Shirt, title: 'Collection', text: 'Des pièces pensées pour révéler votre style.' },
  { to: '/realisations', icon: Images, title: 'Réalisations', text: 'Des créations cousues avec attention.' },
  { to: '/videos', icon: Play, title: 'Vidéos', text: 'Les gestes et les coulisses de l’atelier.' },
]

const MEASURE_STEPS = [
  { icon: Send, title: 'Vous recevez votre lien', text: 'L’atelier vous envoie un lien privé unique associé à votre commande.' },
  { icon: Ruler, title: 'Vous renseignez vos mesures', text: 'En centimètres, guidé pas à pas avec un schéma clair.' },
  { icon: Download, title: 'Vous gardez votre PDF', text: 'Un récapitulatif prêt pour l’atelier avec colonne « Réel » pour le tailleur.' },
]

export default function Home() {
  usePageMeta('FamousOutfits — L’élégance sur mesure', {
    description: 'Créations uniques, pièces sur mesure et prise de mesures guidée par l’atelier FamousOutfits.',
  })
  const { settings } = useSettings()
  const { mode } = useTheme()
  const hasWhatsapp = settings.whatsapp.replace(/[^0-9]/g, '').length > 0

  return (
    <div className="py-6 sm:py-10 space-y-12 sm:space-y-16">
      <section className="grid lg:grid-cols-[1.02fr_.98fr] gap-8 lg:gap-12 items-center animate-fade-up">
        <div className="relative z-10">
          <p className="chip bg-cream text-terracotta">
            {mode === 'mechide' ? <Heart size={14} className="fill-terracotta" /> : <Sparkles size={14} />}
            {mode === 'mechide' ? 'Édition Mechide · Rose d’amour' : 'L’atelier FamousOutfits'}
          </p>
          <h1 className="font-display text-[3.3rem] leading-[.92] sm:text-6xl lg:text-7xl font-semibold mt-5 tracking-tight">
            L’élégance<br />
            <span className="text-terracotta italic font-medium">sur mesure.</span>
          </h1>
          <p className="text-muted text-base sm:text-lg leading-relaxed mt-5 max-w-md">
            Des créations uniques, pensées avec vous et confectionnées avec précision. Parce qu’un vêtement doit vous ressembler.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 mt-7">
            <Link to="/collection" className="btn btn-primary">
              Découvrir la collection
              <ArrowRight size={17} />
            </Link>
            {hasWhatsapp && (
              <a
                className="btn btn-outline"
                href={waLink(settings.whatsapp, 'Bonjour FamousOutfits ! Je souhaite échanger sur une création sur mesure.')}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={17} />
                Parler à l’atelier
              </a>
            )}
          </div>
          <div className="flex items-center gap-2 mt-6 text-xs font-semibold text-muted">
            <Scissors size={15} className="text-terracotta" />
            Du premier échange au dernier point
          </div>
        </div>

        <div className="relative image-zoom">
          <div className="absolute -top-5 -right-3 w-24 h-24 rounded-full border border-gold/40 animate-float-soft" aria-hidden="true" />
          <div className="mechide-halo absolute -inset-4 rounded-[36px] bg-rose/30 blur-2xl -z-10" aria-hidden="true" />
          <img
            src={theme.brand.heroPhoto}
            alt={theme.brand.designer}
            width={900}
            height={900}
            fetchPriority="high"
            decoding="async"
            className="w-full h-[380px] sm:h-[470px] lg:h-[520px] object-cover object-top rounded-[28px] shadow-xl bg-black"
          />
          <div className="absolute bottom-4 left-4 right-4 bg-surface/92 backdrop-blur-md border border-line/60 rounded-2xl p-4 flex items-center gap-3 shadow-lg">
            <span className="w-10 h-10 rounded-full bg-cream text-terracotta grid place-items-center shrink-0">
              {mode === 'mechide' ? <Heart size={18} className="fill-terracotta" /> : <Scissors size={19} />}
            </span>
            <div>
              <p className="font-display text-xl font-bold leading-none">Fait pour vous</p>
              <p className="text-xs text-muted mt-1">{theme.brand.designer}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="animate-fade-up" style={{ animationDelay: '90ms' }}>
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-terracotta">L’univers de l’atelier</p>
            <h2 className="font-display text-4xl font-semibold mt-2">À découvrir</h2>
          </div>
          <Link to="/collection" className="hidden sm:inline-flex items-center gap-1 min-h-11 text-sm font-bold text-terracotta">
            Tout voir<ArrowRight size={15} />
          </Link>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          {CARDS.map((card, index) => {
            const Icon = card.icon
            return (
              <Link key={card.to} to={card.to} className="card hover-lift group p-6 flex flex-col justify-between bg-surface">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="w-12 h-12 rounded-2xl bg-cream text-terracotta grid place-items-center">
                      <Icon size={22} />
                    </span>
                    <span className="font-display text-3xl font-bold text-rose">0{index + 1}</span>
                  </div>
                  <h3 className="font-display text-3xl font-bold mt-5">{card.title}</h3>
                  <p className="text-sm text-muted mt-1.5 leading-relaxed">{card.text}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-terracotta mt-6">
                  Explorer
                  <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="relative overflow-hidden rounded-[28px] surface-contrast p-6 sm:p-9 animate-fade-up" style={{ animationDelay: '140ms' }}>
        <div className="absolute -right-16 -top-20 w-64 h-64 rounded-full border border-white/10" aria-hidden="true" />
        <div className="relative grid lg:grid-cols-[.9fr_1.1fr] gap-8">
          <div>
            <p className="chip bg-white/10 text-rose"><Ruler size={14} />Prise de mesures guidée</p>
            <h2 className="font-display text-4xl sm:text-5xl font-semibold mt-4 leading-none">
              Un formulaire<br /><span className="text-rose italic">rien que pour vous.</span>
            </h2>
            <p className="text-sm opacity-85 leading-relaxed mt-4 max-w-sm">
              Recevez un lien privé contenant uniquement les mesures nécessaires à votre tenue, adapté à votre ticket.
            </p>
            {hasWhatsapp && (
              <a
                className="btn btn-wa w-full sm:w-auto mt-6"
                href={waLink(settings.whatsapp, 'Bonjour FamousOutfits ! Je souhaite recevoir un lien privé pour renseigner mes mesures.')}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={17} />
                Demander mon lien de mesures
              </a>
            )}
          </div>
          <ol className="grid gap-3">
            {MEASURE_STEPS.map((step, index) => {
              const Icon = step.icon
              return (
                <li key={step.title} className="flex gap-3 bg-white/[.08] border border-white/10 rounded-2xl p-4">
                  <span className="w-9 h-9 rounded-full bg-white/10 text-rose grid place-items-center shrink-0">
                    <Icon size={17} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-rose">0{index + 1}</p>
                    <h3 className="font-semibold text-sm mt-0.5">{step.title}</h3>
                    <p className="text-xs opacity-80 leading-relaxed mt-1">{step.text}</p>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      <div className="flex items-center justify-center gap-2 text-xs text-muted">
        <Check size={14} className="text-terracotta" />
        Créations uniques · Écoute · Précision
      </div>
    </div>
  )
}
