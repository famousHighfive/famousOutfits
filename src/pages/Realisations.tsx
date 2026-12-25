import { ArrowLeft, Calendar, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import SupabaseNotice from '../components/SupabaseNotice'
import { formatLocalDate } from '../lib/format'
import { usePageMeta } from '../lib/meta'
import { fetchPublicCreationById, fetchPublicCreations, type Creation } from '../lib/store'
import { isSupabaseConfigured } from '../lib/supabase'

export function RealisationsList() {
  usePageMeta('Réalisations — FamousOutfits', {
    description: 'Portfolio des modèles cousus pour nos clientes, publiés avec leur accord.',
  })
  const [creations, setCreations] = useState<Creation[]>([])
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    fetchPublicCreations()
      .then((data) => { if (active) setCreations(data) })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Chargement impossible.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  if (!isSupabaseConfigured) return <SupabaseNotice title="Réalisations en attente de connexion" />

  return (
    <div className="py-6 sm:py-10 space-y-6 animate-fade-up">
      <div>
        <p className="chip bg-cream text-terracotta"><Sparkles size={14} />Portfolio de l’atelier</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold mt-3">Réalisations</h1>
        <p className="text-muted text-sm mt-2 max-w-xl leading-relaxed">
          Des modèles cousus sur mesure, publiés uniquement avec l’accord de chaque cliente.
        </p>
      </div>

      {error && <p className="card p-4 text-sm text-terracotta" role="alert">{error}</p>}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => <div key={n} className="card h-72 animate-pulse bg-cream/60" />)}
        </div>
      ) : creations.length === 0 ? (
        <div className="card p-8 text-center">
          <Sparkles className="mx-auto text-terracotta" size={34} strokeWidth={1.5} />
          <h2 className="font-display text-3xl font-bold mt-3">Les réalisations arrivent bientôt</h2>
          <p className="text-sm text-muted mt-2">Les photos seront publiées après l’accord de chaque cliente.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {creations.map((creation) => (
            <Link key={creation.id} to={`/realisations/${creation.id}`} className="card image-zoom hover-lift group">
              <div className="h-60 bg-cream overflow-hidden">
                {creation.photoUrl && (
                  <img
                    src={creation.photoUrl}
                    alt={creation.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="p-4">
                <h2 className="font-display text-2xl font-bold leading-tight">{creation.title}</h2>
                <p className="text-xs text-muted mt-1">{creation.fabric}</p>
                <p className="text-xs text-muted mt-2 flex items-center gap-1.5">
                  <Calendar size={13} />
                  {formatLocalDate(creation.date)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export function RealisationDetail() {
  const { id = '' } = useParams()
  const [creation, setCreation] = useState<Creation | null>(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)

  usePageMeta(creation ? `${creation.title} — FamousOutfits` : 'Réalisation — FamousOutfits')

  useEffect(() => {
    if (!isSupabaseConfigured || !id) return
    let active = true
    fetchPublicCreationById(id)
      .then((data) => { if (active) setCreation(data) })
      .catch(() => { if (active) setCreation(null) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [id])

  if (!isSupabaseConfigured) return <SupabaseNotice />

  if (loading) {
    return (
      <div className="min-h-[50vh] grid place-items-center" role="status" aria-label="Chargement">
        <span className="w-9 h-9 rounded-full border-2 border-rose border-t-terracotta animate-spin" />
      </div>
    )
  }

  if (!creation) {
    return (
      <div className="py-16 text-center space-y-4">
        <p className="text-muted">Réalisation introuvable ou masquée.</p>
        <Link className="btn btn-outline" to="/realisations">Retour</Link>
      </div>
    )
  }

  return (
    <div className="py-6 sm:py-10 max-w-3xl mx-auto space-y-6 animate-fade-up">
      <Link to="/realisations" className="text-terracotta font-semibold text-sm inline-flex items-center gap-1.5 min-h-11">
        <ArrowLeft size={15} />
        Toutes les réalisations
      </Link>
      {creation.photoUrl && (
        <img
          src={creation.photoUrl}
          alt={creation.title}
          decoding="async"
          className="w-full h-[420px] sm:h-[520px] object-cover rounded-[28px] bg-cream"
        />
      )}
      <div>
        <h1 className="font-display text-4xl font-bold">{creation.title}</h1>
        {creation.clientName && <p className="text-sm text-terracotta font-semibold mt-2">Pour {creation.clientName}</p>}
        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex gap-3">
            <dt className="font-semibold w-24 shrink-0">Tissu</dt>
            <dd className="text-muted">{creation.fabric}</dd>
          </div>
          <div className="flex gap-3">
            <dt className="font-semibold w-24 shrink-0">Date</dt>
            <dd className="text-muted">{formatLocalDate(creation.date)}</dd>
          </div>
          {creation.description && (
            <div className="flex gap-3">
              <dt className="font-semibold w-24 shrink-0">Détails</dt>
              <dd className="text-muted leading-relaxed">{creation.description}</dd>
            </div>
          )}
        </dl>
      </div>
    </div>
  )
}
