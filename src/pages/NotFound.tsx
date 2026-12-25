import { Link } from 'react-router-dom'
import { ArrowLeft, Compass } from 'lucide-react'
import { usePageMeta } from '../lib/meta'

export default function NotFound() {
  usePageMeta('Page introuvable — FamousOutfits', { noindex: true })
  return (
    <div className="py-16 text-center space-y-4 animate-fade-up">
      <span className="w-16 h-16 rounded-full bg-cream text-terracotta grid place-items-center mx-auto">
        <Compass size={30} strokeWidth={1.5} />
      </span>
      <h1 className="font-display text-5xl font-semibold">Page introuvable</h1>
      <p className="text-sm text-muted max-w-sm mx-auto">
        Cette adresse n’existe pas ou a été déplacée.
      </p>
      <Link to="/" className="btn btn-primary inline-flex">
        <ArrowLeft size={16} />
        Retour à l’accueil
      </Link>
    </div>
  )
}
