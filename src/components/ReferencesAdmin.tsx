import { ExternalLink, Search, Shirt } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatPrice } from '../lib/format'
import { fetchAllOutfitsAdmin, type Outfit } from '../lib/store'
import AdminHelpGuide from './AdminHelpGuide'

const HELP_STEPS = [
  { title: 'Copier la référence', text: 'Repérez le code FO-XXXXXX sur le PDF de commande envoyé par la cliente.' },
  { title: 'Coller dans la barre', text: 'La page reste vide tant que vous ne cherchez rien. Tapez la référence ou un mot clé.', target: '[data-tour="ref-search"]' },
  { title: 'Retrouver la tenue', text: 'La tenue correspondante s’affiche instantanément avec ses tissus, tailles et prix.', target: '[data-tour="ref-result"]' },
]

/** Outil admin pour retrouver instantanément une tenue depuis sa référence panier. */
export default function ReferencesAdmin() {
  const [outfits, setOutfits] = useState<Outfit[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAllOutfitsAdmin()
      .then((data) => setOutfits(data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const q = query.trim().toLowerCase()
  const matches = q
    ? outfits.filter(
        (o) =>
          o.reference.toLowerCase().includes(q) ||
          o.name.toLowerCase().includes(q) ||
          o.category.toLowerCase().includes(q) ||
          o.description.toLowerCase().includes(q) ||
          o.variants.some((v) => v.name.toLowerCase().includes(q)),
      )
    : []

  return (
    <section className="space-y-5">
      <AdminHelpGuide
        storageKey="references"
        heading="Comment retrouver une tenue depuis un PDF ?"
        steps={HELP_STEPS}
      />

      <div className="card p-5 bg-cream border-0 space-y-3">
        <div>
          <h2 className="font-display text-3xl font-bold">Retrouver un modèle</h2>
          <p className="text-sm text-muted mt-1">
            Collez la référence du PDF panier d’une cliente (ex. <strong>FO-7K3M9Q</strong>) ou un mot de la description pour afficher le modèle exact.
          </p>
        </div>
        <div data-tour="ref-search" className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Coller la référence (FO-...) ici…"
            className="input !pl-11"
          />
        </div>
      </div>

      {!q ? (
        <div data-tour="ref-result" className="card p-10 text-center space-y-2 border-dashed">
          <Search size={32} className="mx-auto text-muted/70" strokeWidth={1.5} />
          <p className="font-semibold text-sm text-ink">Aucun modèle affiché pour le moment</p>
          <p className="text-xs text-muted">Saisissez ou collez une référence ci-dessus pour faire apparaître l’article correspondant.</p>
        </div>
      ) : loading ? (
        <div className="card p-6 text-sm text-muted">Recherche en cours…</div>
      ) : matches.length === 0 ? (
        <div className="card p-8 text-center space-y-2">
          <Shirt size={30} className="mx-auto text-muted" />
          <p className="font-semibold text-sm">Aucun modèle trouvé pour « {query} ».</p>
          <p className="text-xs text-muted">Vérifiez le code référence ou essayez un mot du titre.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {matches.map((outfit) => (
            <article key={outfit.id} className="card p-4 space-y-3 animate-fade-up">
              <div className="flex gap-3">
                {outfit.coverPhoto ? (
                  <img src={outfit.coverPhoto} alt={outfit.name} className="w-20 h-24 rounded-xl object-cover bg-cream shrink-0" />
                ) : (
                  <span className="w-20 h-24 rounded-xl bg-cream grid place-items-center text-muted shrink-0"><Shirt size={22} /></span>
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <span className="chip bg-cream text-terracotta text-[10px]">Réf. {outfit.reference}</span>
                  <h3 className="font-display text-2xl font-bold leading-tight">{outfit.name}</h3>
                  <p className="text-xs text-muted">{outfit.category} · {formatPrice(outfit.price, outfit.currency)}</p>
                  {outfit.description && <p className="text-xs text-muted line-clamp-2">{outfit.description}</p>}
                </div>
              </div>
              {outfit.variants.length > 0 && (
                <div className="flex gap-2 overflow-x-auto no-scrollbar">
                  {outfit.variants.map((v) => (
                    <div key={v.id} className="shrink-0 w-16 text-center">
                      <img src={v.photo} alt={v.name} className="w-16 h-16 rounded-lg object-cover border border-line" />
                      <p className="text-[10px] text-muted truncate mt-1">{v.name}</p>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-between text-xs pt-1 border-t border-line">
                <span className="text-muted">Tailles : {outfit.sizes.join(', ') || 'à définir'}</span>
                {outfit.published && (
                  <Link to={`/collection/${outfit.id}`} target="_blank" className="text-terracotta font-semibold inline-flex items-center gap-1">
                    Voir la fiche<ExternalLink size={13} />
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
