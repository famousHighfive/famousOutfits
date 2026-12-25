import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Calendar, Sparkles } from 'lucide-react'
import { store } from '../lib/store'

export function RealisationsList() {
  const creations = store.creations
  return (
    <div className="py-6 sm:py-10 space-y-6 animate-fade-up">
      <div><p className="chip bg-cream text-terracotta"><Sparkles size={14} />Portfolio de l’atelier</p><h1 className="font-display text-5xl font-semibold mt-3">Réalisations</h1><p className="text-muted text-sm mt-2 max-w-xl leading-relaxed">Des modèles cousus pour les clientes, publiés avec leur accord.</p></div>
      {creations.length === 0 ? <div className="card p-8 text-center"><Sparkles className="mx-auto text-terracotta" size={34} strokeWidth={1.5} /><h2 className="font-display text-3xl font-bold mt-3">Les réalisations arrivent bientôt</h2><p className="text-sm text-muted mt-2">Les photos seront ajoutées après l’accord de chaque cliente.</p></div> : <div className="grid grid-cols-2 gap-4">{creations.map((creation) => <Link key={creation.id} to={`/realisations/${creation.id}`} className="card image-zoom hover-lift group"><div className="h-52 overflow-hidden"><img src={creation.photo} alt={creation.title} className="w-full h-full object-cover" /></div><div className="p-4"><h2 className="font-display text-xl font-bold leading-tight">{creation.title}</h2><p className="text-xs text-muted mt-2 flex items-center gap-1.5"><Calendar size={13} />{new Date(creation.date).toLocaleDateString('fr-FR')}</p></div></Link>)}</div>}
    </div>
  )
}

export function RealisationDetail() {
  const { id } = useParams()
  const creation = store.allCreations.find((item) => item.id === id && item.published && item.agreementDate)
  if (!creation) return <div className="py-16 text-center"><p>Réalisation introuvable ou masquée.</p><Link className="btn btn-outline mt-4" to="/realisations">Retour</Link></div>
  return (
    <div className="py-6 space-y-5 animate-fade-up">
      <Link to="/realisations" className="text-terracotta font-semibold text-sm inline-flex items-center gap-1.5"><ArrowLeft size={15} />Toutes les réalisations</Link>
      <img src={creation.photo} alt={creation.title} className="w-full h-[440px] object-cover rounded-[28px]" />
      <div><h1 className="font-display text-4xl font-bold">{creation.title}</h1>{creation.clientName && <p className="text-sm text-muted mt-2">Pour {creation.clientName}</p>}<dl className="mt-4 space-y-3 text-sm"><div className="flex gap-3"><dt className="font-semibold w-20">Tissu</dt><dd className="text-muted">{creation.fabric}</dd></div><div className="flex gap-3"><dt className="font-semibold w-20">Date</dt><dd className="text-muted">{new Date(creation.date).toLocaleDateString('fr-FR')}</dd></div><div className="flex gap-3"><dt className="font-semibold w-20">Description</dt><dd className="text-muted leading-relaxed">{creation.description}</dd></div></dl></div>
      <p className="text-xs text-muted italic">Contenu de démonstration provisoire — à remplacer par les informations validées par l’atelier.</p>
    </div>
  )
}
