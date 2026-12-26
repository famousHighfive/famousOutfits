import { ArrowRight, Check, FileText, Heart, Images, MessageCircle, Play, Ruler, Scissors, Shirt } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ContactModal from '../components/ContactModal'
import { useSettings } from '../components/SettingsContext'
import { useTheme } from '../components/ThemeProvider'
import { formatPrice } from '../lib/format'
import { usePageMeta } from '../lib/meta'
import { fetchPublicOutfits, type Outfit } from '../lib/store'
import { isSupabaseConfigured } from '../lib/supabase'
import { theme, waLink } from '../theme'

const UNIVERSE_CARDS = [
  {
    to: '/collection',
    icon: Shirt,
    title: 'Collection',
    text: 'Mes tenues faites pour vous, confectionnées avec soin pour tout type de personne et de silhouette.',
  },
  {
    to: '/realisations',
    icon: Images,
    title: 'Réalisations',
    text: 'Les modèles cousus pour mes clientes, de l’inspiration de départ jusqu’au résultat final.',
  },
  {
    to: '/videos',
    icon: Play,
    title: 'Vidéos',
    text: 'Mes tutos pour savoir comment porter une de mes créations, choisir un tissu ou bien prendre vos mesures.',
  },
]

const MEASURE_STEPS = [
  {
    icon: FileText,
    title: 'Tu reçois ta fiche de mesures',
    text: 'En lien privé, en image ou en PDF — selon ce qui est le plus pratique pour toi.',
  },
  {
    icon: Ruler,
    title: 'Tu passes chez un tailleur proche',
    text: 'Il relève les mesures inscrites sur la fiche (bomba, agavo, chemise, robe, jupe…) et les note sur papier ou bloc-notes.',
  },
  {
    icon: MessageCircle,
    title: 'Tu me les renvoies à distance',
    text: 'Envoie-moi la photo de ta feuille, le PDF ou le lien par WhatsApp ou un autre canal, et je lance la confection.',
  },
]

export default function Home() {
  usePageMeta('FamousOutfits — Des tenues faites pour vous', {
    description: 'Styliste modéliste à Cotonou : tenues sur mesure, créations clientes, tutos vidéo et prise de mesures à distance.',
  })
  const { settings } = useSettings()
  const { mode } = useTheme()
  const [featured, setFeatured] = useState<Outfit[]>([])
  const [contactOpen, setContactOpen] = useState(false)
  const hasWhatsapp = settings.whatsapp.replace(/[^0-9]/g, '').length > 0

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    fetchPublicOutfits()
      .then((list) => { if (active) setFeatured(list.slice(0, 2)) })
      .catch(() => {})
    return () => { active = false }
  }, [])

  return (
    <div className="space-y-16 sm:space-y-20">
      {/* =====================================================================
          HERO SPLIT STYLE « VELORA »
          Moitié gauche claire / Moitié droite colorée / Grand titre enjambant
          ===================================================================== */}
      <section className="relative min-h-[78vh] sm:min-h-[84vh] w-full overflow-hidden">
        {/* Arrière-plan 50/50 */}
        <div className="absolute inset-0 grid grid-cols-2" aria-hidden="true">
          <div style={{ background: 'var(--fo-bg)' }} />
          <div style={{ background: 'var(--fo-hero-split)' }} />
        </div>

        {/* Contenu principal */}
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 min-h-[78vh] sm:min-h-[84vh] flex flex-col justify-between py-8 sm:py-12">
          {/* Petite pastille haute */}
          <div className="flex items-center justify-between gap-2">
            <span className="chip bg-surface/90 text-terracotta border border-line shadow-xs">
              {mode === 'mechide' ? <Heart size={13} className="fill-terracotta" /> : <Scissors size={13} />}
              {mode === 'mechide' ? 'Édition Mechide · Rose d’amour' : 'Couture sur mesure'}
            </span>
            <span className="chip bg-white/18 text-white backdrop-blur-xs border border-white/25 hidden sm:inline-flex">
              Cotonou & à distance
            </span>
          </div>

          {/* Zone centrale : mot géant FAMOUS | OUTFITS + photo Mechide au centre */}
          <div className="relative flex items-center justify-center my-4 sm:my-0">
            <div
              className="pointer-events-none select-none w-full grid grid-cols-2 items-center leading-none"
              aria-hidden="true"
            >
              <span
                className="font-display font-bold tracking-[0.02em] text-right pr-2 sm:pr-4 md:pr-8 text-[clamp(2.5rem,9.8vw,8.6rem)]"
                style={{ color: 'var(--fo-ink)' }}
              >
                FAM
              </span>
              <span className="font-display font-bold tracking-[0.02em] text-left pl-2 sm:pl-4 md:pl-8 text-[clamp(2.5rem,9.8vw,8.6rem)] text-white">
                OUS
              </span>
            </div>

            {/* Portrait de Mechide centré sur la ligne de séparation */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="relative w-[220px] sm:w-[300px] md:w-[340px] lg:w-[370px] aspect-[3/4] rounded-[28px] overflow-hidden shadow-2xl ring-4 ring-white/25 bg-black animate-fade-up">
                <img
                  src={theme.brand.heroPhoto}
                  alt={theme.brand.designer}
                  fetchPriority="high"
                  decoding="async"
                  className="w-full h-full object-cover object-top"
                />
              </div>
            </div>

            {/* Cartes flottantes (vrais articles publiés si présents) */}
            {featured[0] && (
              <Link
                to={`/collection/${featured[0].id}`}
                className="hidden md:flex items-center gap-3 absolute left-0 -top-6 bg-surface/95 backdrop-blur-md border border-line rounded-2xl p-2.5 shadow-xl max-w-[230px] hover-lift"
              >
                {featured[0].coverPhoto && (
                  <img src={featured[0].coverPhoto} alt="" className="w-12 h-14 rounded-xl object-cover shrink-0 bg-cream" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink truncate">{featured[0].name}</p>
                  <p className="text-[11px] font-semibold text-terracotta mt-0.5">
                    {formatPrice(featured[0].price, featured[0].currency)}
                  </p>
                </div>
              </Link>
            )}

            {featured[1] && (
              <Link
                to={`/collection/${featured[1].id}`}
                className="hidden md:flex items-center gap-3 absolute right-0 bottom-2 bg-white/18 backdrop-blur-md border border-white/30 rounded-2xl p-2.5 shadow-xl max-w-[230px] text-white hover-lift"
              >
                {featured[1].coverPhoto && (
                  <img src={featured[1].coverPhoto} alt="" className="w-12 h-14 rounded-xl object-cover shrink-0 bg-black/20" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{featured[1].name}</p>
                  <p className="text-[11px] text-white/85 mt-0.5">
                    {formatPrice(featured[1].price, featured[1].currency)}
                  </p>
                </div>
              </Link>
            )}
          </div>

          {/* Bas du hero : message proche des clientes + CTA */}
          <div className="grid sm:grid-cols-2 items-end gap-5 pt-24 sm:pt-20 md:pt-12">
            <div className="space-y-3 max-w-sm bg-ivory/85 sm:bg-transparent backdrop-blur-sm sm:backdrop-blur-none p-4 sm:p-0 rounded-2xl">
              <h1 className="sr-only">FamousOutfits — {theme.brand.designer}</h1>
              <p className="text-sm text-ink/90 leading-relaxed font-medium">
                Crée ton propre style. Des tenues faites pour vous, pensées avec passion par <strong>Mechide</strong> pour révéler votre beauté.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <Link to="/collection" className="btn btn-primary text-sm">
                  Voir mes tenues
                  <ArrowRight size={16} />
                </Link>
                <button
                  type="button"
                  onClick={() => setContactOpen(true)}
                  className="btn btn-outline text-sm"
                >
                  Me contacter
                </button>
              </div>
            </div>

            <div className="hidden sm:flex justify-end">
              <Link
                to="/a-propos"
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-white/95 hover:text-rose transition bg-black/20 backdrop-blur-xs px-4 py-2.5 rounded-full border border-white/25"
              >
                Découvrir Mechide
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          UNIVERS DE L'ATELIER (Vocabulaire proche des clientes)
          ===================================================================== */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 animate-fade-up">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-terracotta">Mon univers</p>
            <h2 className="font-display text-4xl sm:text-5xl font-semibold mt-1">Tout ce que je fais pour vous</h2>
          </div>
          <Link to="/collection" className="hidden sm:inline-flex items-center gap-1 min-h-11 text-sm font-bold text-terracotta">
            Tout voir<ArrowRight size={15} />
          </Link>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          {UNIVERSE_CARDS.map((card, index) => {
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
                  <p className="text-sm text-muted mt-2 leading-relaxed">{card.text}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-terracotta mt-6">
                  Découvrir
                  <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* =====================================================================
          MESURES À DISTANCE (Clair, rassurant, lien / PDF / image)
          ===================================================================== */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 animate-fade-up">
        <div className="relative overflow-hidden rounded-[28px] surface-contrast p-6 sm:p-10">
          <div className="absolute -right-16 -top-20 w-64 h-64 rounded-full border border-white/10" aria-hidden="true" />
          <div className="relative grid lg:grid-cols-[0.95fr_1.05fr] gap-8 items-center">
            <div className="space-y-4">
              <p className="chip bg-white/12 text-rose"><Ruler size={14} />Même à distance</p>
              <h2 className="font-display text-4xl sm:text-5xl font-semibold leading-[1.02]">
                Sans qu’on se rencontre,<br />
                <span className="text-rose italic">je peux coudre à ta taille.</span>
              </h2>
              <p className="text-sm opacity-88 leading-relaxed max-w-md">
                Que tu sois loin de Cotonou ou pressée, obtiens simplement ta fiche de mesures (lien, image ou PDF). Tu peux te la faire prendre chez un tailleur près de chez toi pour n’importe quel modèle ou tissu : <strong>bomba, agavo, chemise, robe, jupe…</strong>
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                {hasWhatsapp ? (
                  <a
                    className="btn btn-wa"
                    href={waLink(settings.whatsapp, 'Bonjour Mechide ! Je souhaite obtenir ma fiche de mesures pour une confection.')}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle size={17} />
                    Demander ma fiche
                  </a>
                ) : (
                  <button type="button" onClick={() => setContactOpen(true)} className="btn bg-white text-[#1F1921] hover:bg-rose">
                    Me contacter
                  </button>
                )}
              </div>
            </div>

            <ol className="grid gap-3">
              {MEASURE_STEPS.map((step, index) => {
                const Icon = step.icon
                return (
                  <li key={step.title} className="flex gap-3.5 bg-white/[0.08] border border-white/12 rounded-2xl p-4">
                    <span className="w-10 h-10 rounded-full bg-white/12 text-rose grid place-items-center shrink-0">
                      <Icon size={18} />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-rose">Étape 0{index + 1}</p>
                      <h3 className="font-semibold text-sm mt-0.5">{step.title}</h3>
                      <p className="text-xs opacity-82 leading-relaxed mt-1">{step.text}</p>
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        </div>
      </section>

      <div className="flex items-center justify-center gap-2 text-xs text-muted px-4 text-center">
        <Check size={14} className="text-terracotta shrink-0" />
        Fait avec passion · Écoute · Finitions soignées
      </div>

      {contactOpen && <ContactModal onClose={() => setContactOpen(false)} />}
    </div>
  )
}
