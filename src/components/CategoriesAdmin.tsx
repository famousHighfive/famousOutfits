import { Check, Pencil, Plus, Tag, Trash2, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import {
  addCategoryAdmin,
  deleteCategoryAdmin,
  fetchAllOutfitsAdmin,
  fetchCategories,
  renameCategoryAdmin,
  type Category,
  type Outfit,
} from '../lib/store'
import AdminHelpGuide from './AdminHelpGuide'
import ConfirmModal from './ConfirmModal'
import { useToast } from './ToastProvider'

const HELP_STEPS = [
  { title: 'Créer une catégorie', text: 'Saisissez un nom (ex. Robes, Bomba, Agavo, Sacs) puis cliquez sur Ajouter.', target: '[data-tour="cat-form"]' },
  { title: 'Voir le contenu', text: 'Chaque carte affiche le nombre d’articles publiés et masqués classés dans cette catégorie.', target: '[data-tour="cat-list"]' },
  { title: 'Modifier ou supprimer', text: 'Renommer une catégorie met automatiquement à jour les tenues liées. La suppression demande toujours confirmation.', target: '[data-tour="cat-list"]' },
]

export default function CategoriesAdmin() {
  const toast = useToast()
  const [categories, setCategories] = useState<Category[]>([])
  const [outfits, setOutfits] = useState<Outfit[]>([])
  const [loading, setLoading] = useState(true)
  const [newName, setNewName] = useState('')
  const [busy, setBusy] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingValue, setEditingValue] = useState('')
  const [pendingDelete, setPendingDelete] = useState<Category | null>(null)
  const [deleting, setDeleting] = useState(false)

  const reload = async () => {
    try {
      const [c, o] = await Promise.all([fetchCategories(true), fetchAllOutfitsAdmin()])
      setCategories(c)
      setOutfits(o)
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Chargement impossible.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault()
    const clean = newName.trim()
    if (!clean) return
    if (categories.some((c) => c.name.toLowerCase() === clean.toLowerCase())) {
      toast.info('Cette catégorie existe déjà.')
      return
    }
    setBusy(true)
    try {
      await addCategoryAdmin(clean, categories.length + 1)
      setNewName('')
      toast.success(`Catégorie « ${clean} » créée.`)
      await reload()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Création impossible.')
    } finally {
      setBusy(false)
    }
  }

  const handleRename = async (cat: Category) => {
    const clean = editingValue.trim()
    if (!clean || clean === cat.name) {
      setEditingId(null)
      return
    }
    setBusy(true)
    try {
      await renameCategoryAdmin(cat.id, cat.name, clean)
      setEditingId(null)
      toast.success(`Catégorie renommée en « ${clean} ».`)
      await reload()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Modification impossible.')
    } finally {
      setBusy(false)
    }
  }

  const countFor = (catName: string) => {
    const matched = outfits.filter((o) => o.category.trim().toLowerCase() === catName.trim().toLowerCase())
    const published = matched.filter((o) => o.published).length
    return { total: matched.length, published }
  }

  const uncategorizedCount = outfits.filter(
    (o) => !categories.some((c) => c.name.trim().toLowerCase() === o.category.trim().toLowerCase()),
  ).length

  if (loading) return <div className="card p-6 text-sm text-muted">Chargement des catégories…</div>

  return (
    <section className="space-y-5">
      <AdminHelpGuide
        storageKey="categories"
        heading="Comment organiser vos catégories ?"
        steps={HELP_STEPS}
      />

      <div className="card p-5 space-y-4">
        <div>
          <h2 className="font-display text-3xl font-bold">Mes catégories</h2>
          <p className="text-sm text-muted mt-1">
            Créez vos rayons une fois : ils seront proposés automatiquement lors de l’ajout d’une tenue dans Collection.
          </p>
        </div>

        <form data-tour="cat-form" onSubmit={(e) => void handleAdd(e)} className="flex flex-col sm:flex-row gap-2.5">
          <input
            className="input flex-1"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Ex. Robes, Hauts, Bomba, Agavo, Sacs…"
            required
          />
          <button type="submit" disabled={busy} className="btn btn-primary shrink-0">
            <Plus size={17} />
            {busy ? 'Ajout…' : 'Ajouter'}
          </button>
        </form>
      </div>

      {categories.length === 0 ? (
        <div className="card p-8 text-center space-y-2 border-dashed">
          <Tag size={30} className="mx-auto text-terracotta" strokeWidth={1.5} />
          <h3 className="font-display text-2xl font-bold">Aucune catégorie pour le moment</h3>
          <p className="text-sm text-muted">Ajoutez votre première catégorie juste au-dessus.</p>
        </div>
      ) : (
        <div data-tour="cat-list" className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {categories.map((cat) => {
            const stats = countFor(cat.name)
            const isEditing = editingId === cat.id
            return (
              <article key={cat.id} className="card p-4 space-y-3 flex flex-col justify-between">
                {isEditing ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      className="input !min-h-10 !py-1 text-sm flex-1 min-w-0"
                      value={editingValue}
                      onChange={(e) => setEditingValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') { e.preventDefault(); void handleRename(cat) }
                        if (e.key === 'Escape') setEditingId(null)
                      }}
                    />
                    <button type="button" aria-label="Enregistrer" disabled={busy} onClick={() => void handleRename(cat)} className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 grid place-items-center cursor-pointer shrink-0">
                      <Check size={16} />
                    </button>
                    <button type="button" aria-label="Annuler" onClick={() => setEditingId(null)} className="w-10 h-10 rounded-xl bg-cream text-muted grid place-items-center cursor-pointer shrink-0">
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">
                    <span className="w-10 h-10 rounded-xl bg-cream text-terracotta grid place-items-center shrink-0">
                      <Tag size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-2xl font-bold leading-tight truncate">{cat.name}</h3>
                      <p className="text-xs text-muted mt-1">
                        <strong className="text-ink">{stats.total}</strong> article{stats.total > 1 ? 's' : ''}
                        {stats.total > 0 ? ` · ${stats.published} publié${stats.published > 1 ? 's' : ''}` : ''}
                      </p>
                    </div>
                  </div>
                )}

                {!isEditing && (
                  <div className="flex gap-2 pt-2 border-t border-line/70">
                    <button
                      type="button"
                      className="btn btn-outline !px-3 !min-h-10 text-xs flex-1"
                      onClick={() => { setEditingId(cat.id); setEditingValue(cat.name) }}
                    >
                      <Pencil size={13} />Renommer
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline !px-3 !min-h-10 text-xs text-terracotta"
                      onClick={() => setPendingDelete(cat)}
                      aria-label={`Supprimer ${cat.name}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}

      {uncategorizedCount > 0 && (
        <p className="text-xs text-muted bg-cream rounded-2xl p-3">
          {uncategorizedCount} tenue{uncategorizedCount > 1 ? 's' : ''} utilise{uncategorizedCount > 1 ? 'nt' : ''} un nom de catégorie qui n’est pas encore listé ici.
        </p>
      )}

      {pendingDelete && (
        <ConfirmModal
          title="Supprimer cette catégorie ?"
          message={`La catégorie « ${pendingDelete.name} » sera retirée. Les tenues existantes ne seront pas supprimées.`}
          confirmLabel="Supprimer"
          busy={deleting}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            setDeleting(true)
            void deleteCategoryAdmin(pendingDelete.id)
              .then(() => {
                toast.success(`Catégorie « ${pendingDelete.name} » supprimée.`)
                setPendingDelete(null)
                return reload()
              })
              .catch((c) => toast.error(c instanceof Error ? c.message : 'Suppression impossible.'))
              .finally(() => setDeleting(false))
          }}
        />
      )}
    </section>
  )
}
