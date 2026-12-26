import { AlertTriangle, X } from 'lucide-react'
import { useEffect } from 'react'
import ModalPortal from './ModalPortal'

export interface ConfirmModalProps {
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Modal de confirmation réutilisable (remplace tout alert/confirm natif). */
export default function ConfirmModal({
  title,
  message,
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  danger = true,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onCancel()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [busy, onCancel])

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[140] h-dvh w-screen bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        onClick={() => { if (!busy) onCancel() }}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div
          className="w-full max-w-sm bg-ivory border border-line rounded-[28px] p-6 shadow-2xl space-y-4 animate-fade-up"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3">
            <span
              className={`w-11 h-11 rounded-2xl grid place-items-center shrink-0 ${
                danger ? 'bg-red-100 text-red-700' : 'bg-cream text-terracotta'
              }`}
            >
              <AlertTriangle size={21} />
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              aria-label="Fermer"
              className="w-10 h-10 rounded-full grid place-items-center hover:bg-cream cursor-pointer shrink-0 disabled:opacity-50"
            >
              <X size={19} />
            </button>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-display text-3xl font-bold leading-tight">{title}</h3>
            <p className="text-sm text-muted leading-relaxed">{message}</p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              className="btn btn-outline text-sm"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onConfirm}
              className={`btn text-sm ${
                danger ? 'bg-red-600 text-white hover:bg-red-700' : 'btn-primary'
              }`}
            >
              {busy ? 'Patientez…' : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  )
}
