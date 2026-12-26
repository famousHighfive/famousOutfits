import { Loader2 } from 'lucide-react'

/** Loader plein bloc affiché à la place de la zone média pendant tout un upload. */
export default function UploadLoader({ label = 'Envoi du média en cours…' }: { label?: string }) {
  return (
    <div
      className="rounded-2xl border border-terracotta/30 bg-cream/90 p-8 flex flex-col items-center justify-center gap-3 text-center"
      role="status"
      aria-live="polite"
    >
      <Loader2 size={32} className="text-terracotta animate-spin" />
      <p className="text-sm font-bold text-ink">{label}</p>
      <p className="text-xs text-muted">Veuillez patienter jusqu’à la fin du téléversement…</p>
    </div>
  )
}
