import { CheckSquare, Square, X } from 'lucide-react'
import type { ReactNode } from 'react'

/**
 * Barre compacte de sélection multiple réutilisable dans les menus admin.
 * Permet de tout sélectionner/désélectionner et d'appliquer la même action à plusieurs éléments.
 */
export default function BulkActionBar({
  totalCount,
  selectedCount,
  onToggleAll,
  onClear,
  children,
}: {
  totalCount: number
  selectedCount: number
  onToggleAll: () => void
  onClear: () => void
  children: ReactNode
}) {
  if (totalCount === 0) return null
  const allSelected = selectedCount > 0 && selectedCount === totalCount

  return (
    <div
      className={`rounded-2xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 transition ${
        selectedCount > 0
          ? 'bg-cream border-terracotta/40'
          : 'bg-surface border-line'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleAll}
          className="inline-flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer"
        >
          {allSelected ? (
            <CheckSquare size={17} className="text-terracotta" />
          ) : (
            <Square size={17} className="text-muted" />
          )}
          <span>{allSelected ? 'Tout désélectionner' : 'Tout sélectionner'}</span>
        </button>
        {selectedCount > 0 && (
          <span className="chip bg-terracotta text-white chat-bubble-user">
            {selectedCount} sélectionné{selectedCount > 1 ? 's' : ''}
          </span>
        )}
      </div>

      {selectedCount > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {children}
          <button
            type="button"
            onClick={onClear}
            aria-label="Annuler la sélection"
            className="w-8 h-8 rounded-full border border-line bg-surface text-muted hover:text-ink grid place-items-center cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  )
}
