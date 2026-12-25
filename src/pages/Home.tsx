import { Link } from 'react-router-dom'
import { ArrowRight, MessageCircle, Sparkles, Scissors, Shirt, Images, Play, Ruler, Send, Download, Check } from 'lucide-react'
import { store } from '../lib/store'
import { waLink } from '../theme'

const CARDS = [
  { to: '/collection', icon: Shirt, title: 'Collection', text: 'Des pièces pensées pour révéler votre style.', image: '/images/short-demo.jpg' },
  { to: '/realisations', icon: Images, title: 'Réalisations', text: 'Des créations cousues avec attention.', image: '/images/creation-1.jpg' },
  { to: '/videos', icon: Play, title: 'Vidéos', text: 'Les gestes et les coulisses de l’atelier.', image: '/images/hero.jpg' },
]

const MEASURE_STEPS = [
  { icon: Send, title: 'Vous recevez votre lien', text: 'L’atelier vous envoie un formulaire privé avec votre nom associé au ticket.' },
  { icon: Ruler, title: 'Vous remplissez', text: 'Votre nom, votre sexe et uniquement les mesures demandées, en centimètres.' },
  { icon: Download, title: 'Vous récupérez le PDF', text: 'Un récapitulatif clair pour l’atelier et une colonne « réel » pour le tailleur.' },
]

export default function Home() {
  const s = store.settings
  const measureMessage = 'Bonjour FamousOutfits ! Je souhaite recevoir un lien privé pour renseigner mes mesures.'
  return (
    <div className="py-6 sm:py-10 space-y-12 sm:space-y-16">
      <section className="grid lg:grid-cols-[1.02fr_.98fr] gap-8 lg:gap-12 items-center animate-fade-up">
        <div className="relative z-10">
          <p className="chip bg-cream text-terracotta"><Sparkles size={14} />L’atelier FamousOutfits</p>
          <h1 className="font-display text-[3.4rem] leading-[.92] sm:text-6xl lg:text-7xl font-semibold mt-5 tracking-tight">
            L’élégance<br /><span className="text-terracotta italic font-medium">sur mesure.</span>
          </h1>
          <p className="text-muted text-base sm:text-lg leading-relaxed mt-5 max-w-md">
            Des créations uniques, pensées avec vous et confectionnées avec précision. Parce qu’un vêtement doit vous ressembler.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 mt-7">
            <Link to="/collection" className="btn btn-primary">Découvrir la collection<ArrowRight size={17} /></Link>
            <a className="btn btn-outline" href={waLink(s.whatsapp, 'Bonjour FamousOutfits ! Je souhaite échanger sur une création sur mesure.')} target="_blank" rel="noreferrer"><MessageCircle size={17} />Parler à l’atelier</a>
          </div>
          <div className="flex items-center gap-2 mt-6 text-xs font-semibold text-muted"><Scissors size={15} className="text-terracotta" />Du premier échange à la dernière pointe</div>
        </div>
        <div className="relative image-zoom">
          <div className="absolute -top-5 -right-3 w-24 h-24 rounded-full border border-gold/40 animate-float-soft" aria-hidden="true" />
          <svg className="absolute -bottom-5 -left-4 w-24 h-24 text-gold/60 animate-float-soft" viewBox="0 0 100 100" fill="none" aria-hidden="true"><path d="M50 8v84M8 50h84M20 20l60 60M80 20L20 80" stroke="currentColor" strokeWidth="1.2" /><circle cx="50" cy="50" r="15" stroke="currentColor" /></svg>
          <img src="/images/hero.jpg" alt="Atelier de couture FamousOutfits" className="w-full h-[390px] sm:h-[480px] lg:h-[540px] object-cover rounded-[28px] shadow-xl" />
          <div className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur-md rounded-2xl p-4 flex items-center gap-3 shadow-lg">
            <span className="w-10 h-10 rounded-full bg-cream text-terracotta grid place-items-center shrink-0"><Scissors size={19} /></span>
            <div><p className="font-display text-xl font-bold leading-none">Fait pour vous</p><p className="text-xs text-muted mt-1">Une création, une histoire, une silhouette.</p></div>
          </div>
        </div>
      </section>

      <section className="animate-fade-up" style={{ animationDelay: '100ms' }}>
        <div className="flex items-end justify-between gap-4 mb-5">
          <div><p className="text-xs font-bold uppercase tracking-[.18em] text-terracotta">L’univers de l’atelier</p><h2 className="font-display text-4xl font-semibold mt-2">À découvrir</h2></div>
          <Link to="/collection" className="hidden sm:inline-flex items-center gap-1 text-sm font-bold text-terracotta">Tout voir<ArrowRight size={15} /></Link>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          {CARDS.map((card) => {
            const Icon = card.icon
            return (
              <Link key={card.to} to={card.to} className="card image-zoom hover-lift group">
                <div className="h-40 overflow-hidden"><img src={card.image} alt="" className="w-full h-full object-cover" /></div>
                <div className="p-5">
                  <span className="w-10 h-10 rounded-full bg-cream text-terracotta grid place-items-center"><Icon size={19} /></span>
                  <h3 className="font-display text-2xl font-bold mt-3">{card.title}</h3>
                  <p className="text-sm text-muted mt-1 leading-relaxed">{card.text}</p>
                  <span className="inline-flex items-center gap-1 text-sm font-bold text-terracotta mt-4">Explorer<ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" /></span>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="relative overflow-hidden rounded-[28px] bg-ink text-white p-6 sm:p-9 animate-fade-up" style={{ animationDelay: '160ms' }}>
        <div className="absolute -right-16 -top-20 w-64 h-64 rounded-full border border-white/10" aria-hidden="true" />
        <div className="absolute -right-4 -top-8 w-36 h-36 rounded-full border border-white/10" aria-hidden="true" />
        <div className="relative grid lg:grid-cols-[.9fr_1.1fr] gap-8">
          <div>
            <p className="chip bg-white/10 text-rose"><Ruler size={14} />Prise de mesures guidée</p>
            <h2 className="font-display text-4xl sm:text-5xl font-semibold mt-4 leading-none">Un formulaire<br /><span className="text-rose italic">rien que pour vous.</span></h2>
            <p className="text-sm text-stone-300 leading-relaxed mt-4 max-w-sm">Vous recevrez un fichier privé avec votre nom et les mesures à renseigner pour votre création. Pas de formulaire générique : tout est adapté à votre ticket.</p>
            <a className="btn btn-wa w-full sm:w-auto mt-6" href={waLink(s.whatsapp, measureMessage)} target="_blank" rel="noreferrer"><MessageCircle size={17} />Demander mon lien de mesures</a>
          </div>
          <ol className="grid gap-3">
            {MEASURE_STEPS.map((step, index) => {
              const Icon = step.icon
              return <li key={step.title} className="flex gap-3 bg-white/[.07] border border-white/10 rounded-2xl p-4"><span className="w-9 h-9 rounded-full bg-white/10 text-rose grid place-items-center shrink-0"><Icon size={17} /></span><div><p className="text-xs font-bold text-rose">0{index + 1}</p><h3 className="font-semibold text-sm mt-0.5">{step.title}</h3><p className="text-xs text-stone-300 leading-relaxed mt-1">{step.text}</p></div></li>
            })}
          </ol>
        </div>
      </section>

      <section className="grid sm:grid-cols-[auto_1fr_auto] items-center gap-5 bg-cream rounded-[28px] p-6 sm:p-7 animate-fade-up" style={{ animationDelay: '220ms' }}>
        <span className="w-12 h-12 rounded-full bg-white text-terracotta grid place-items-center"><MessageCircle size={22} /></span>
        <div><h2 className="font-display text-3xl font-semibold">Un échange avant chaque création</h2><p className="text-sm text-muted mt-1 leading-relaxed">Une question sur une coupe, un tissu ou une mesure ? Parlons-en simplement.</p></div>
        <a className="btn btn-primary" href={waLink(s.whatsapp, 'Bonjour FamousOutfits ! J’ai une question sur une création.')} target="_blank" rel="noreferrer">Échanger<ArrowRight size={16} /></a>
      </section>

      <div className="flex items-center justify-center gap-2 text-xs text-muted"><Check size={14} className="text-terracotta" />Créations uniques · Écoute · Précision</div>
    </div>
  )
}
