import { CheckSquare, Square, X } from 'lucide-react'
import type { ReactNode } from 'react'

/**
 * Barre de sélection multiple minimaliste :
 * cachée tant qu'aucun élément n'est sélectionné, puis affiche simplement
 * la case « Tout sélectionner » bien centrée et les actions groupées.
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
  if (totalCount === 0 || selectedCount === 0) return null
  const allSelected = selectedCount === totalCount

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-1 py-1 animate-fade-up">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleAll}
          className="inline-flex items-center gap-2 text-xs font-semibold text-ink hover:text-terracotta transition cursor-pointer"
        >
          {allSelected ? (
            <CheckSquare size={17} className="text-terracotta shrink-0" />
          ) : (
            <Square size={17} className="text-muted shrink-0" />
          )}
          <span className="leading-none">
            {allSelected ? 'Tout désélectionner' : 'Tout sélectionner'}
          </span>
        </button>
        <span className="text-xs font-bold text-terracotta leading-none">
          {selectedCount} sélectionné{selectedCount > 1 ? 's' : ''}
        </span>
      </div>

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
    </div>
  )
}
