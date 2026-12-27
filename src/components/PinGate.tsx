import { Check, KeyRound, LockKeyhole, LogOut, ShieldAlert, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import {
  changeAdminPin,
  getCurrentUserId,
  hasAdminPin,
  setAdminPin,
  signOutAdmin,
  verifyAdminPin,
} from '../lib/store'
import ModalPortal from './ModalPortal'
import { useToast } from './ToastProvider'

const PIN_KEY_PREFIX = 'fo_pin_ok_'
const PIN_REGEX = /^[0-9]{6}$/

export function clearPinSession() {
  try {
    Object.keys(sessionStorage)
      .filter((k) => k.startsWith(PIN_KEY_PREFIX))
      .forEach((k) => sessionStorage.removeItem(k))
  } catch { /* ignore */ }
}

function formatLockTime(iso?: string | null): string {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

function sanitizeDigits(val: string): string {
  return val.replace(/\D/g, '').slice(0, 6)
}

/**
 * Champ PIN 6 chiffres (clavier numérique mobile, masqué).
 */
function PinInput({
  label,
  value,
  onChange,
  disabled,
  autoFocus,
}: {
  label: string
  value: string
  onChange: (next: string) => void
  disabled?: boolean
  autoFocus?: boolean
}) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <input
        type="password"
        inputMode="numeric"
        pattern="[0-9]{6}"
        maxLength={6}
        required
        disabled={disabled}
        autoFocus={autoFocus}
        autoComplete="one-time-code"
        value={value}
        onChange={(e) => onChange(sanitizeDigits(e.target.value))}
        placeholder="••••••"
        className="input mt-1.5 text-center text-2xl tracking-[0.55em] font-bold"
      />
    </label>
  )
}

/**
 * Barrière de sécurité PIN à 6 chiffres affichée après la connexion email/mot de passe.
 * Fonctionne pour Admin et Super Admin.
 */
export default function PinGate({
  spaceLabel,
  onVerified,
  onLogout,
}: {
  spaceLabel: string
  onVerified: () => void
  onLogout: () => void
}) {
  const toast = useToast()
  const [checking, setChecking] = useState(true)
  const [needsSetup, setNeedsSetup] = useState(false)
  const [pin, setPin] = useState('')
  const [pinConfirm, setPinConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [lockedUntil, setLockedUntil] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const init = async () => {
      try {
        const uid = await getCurrentUserId()
        if (!active) return
        setUserId(uid)
        if (uid) {
          try {
            if (sessionStorage.getItem(PIN_KEY_PREFIX + uid) === '1') {
              onVerified()
              return
            }
          } catch { /* ignore */ }
        }
        const exists = await hasAdminPin()
        if (!active) return
        setNeedsSetup(!exists)
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Vérification PIN impossible.')
      } finally {
        if (active) setChecking(false)
      }
    }
    void init()
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const markVerified = () => {
    if (userId) {
      try { sessionStorage.setItem(PIN_KEY_PREFIX + userId, '1') } catch { /* ignore */ }
    }
    onVerified()
  }

  const handleSetup = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!PIN_REGEX.test(pin)) {
      setError('Le code PIN doit contenir exactement 6 chiffres.')
      return
    }
    if (pin !== pinConfirm) {
      setError('Les deux codes PIN ne correspondent pas.')
      return
    }
    setBusy(true)
    try {
      const res = await setAdminPin(pin)
      if (!res.ok) {
        setError(res.error ?? 'Configuration impossible.')
        return
      }
      toast.success('Code PIN enregistré avec succès.')
      markVerified()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Configuration impossible.')
    } finally {
      setBusy(false)
    }
  }

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!PIN_REGEX.test(pin)) {
      setError('Saisissez vos 6 chiffres.')
      return
    }
    setBusy(true)
    try {
      const res = await verifyAdminPin(pin)
      if (res.needsSetup) {
        setNeedsSetup(true)
        setPin('')
        return
      }
      if (!res.ok) {
        setPin('')
        if (res.locked) {
          setLockedUntil(res.lockedUntil ?? null)
        }
        setError(res.error ?? 'Code PIN incorrect.')
        return
      }
      toast.success('Code PIN validé.')
      markVerified()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Vérification impossible.')
    } finally {
      setBusy(false)
    }
  }

  const handleLogout = async () => {
    clearPinSession()
    await signOutAdmin()
    onLogout()
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-ivory grid place-items-center" role="status">
        <span className="w-9 h-9 rounded-full border-2 border-rose border-t-terracotta animate-spin" />
      </div>
    )
  }

  const isLocked = Boolean(lockedUntil)

  return (
    <div className="min-h-screen bg-ivory flex items-center justify-center p-4">
      <div className="card p-6 sm:p-7 w-full max-w-md space-y-5 animate-fade-up">
        <div className="flex items-center justify-between gap-2">
          <span className={`w-14 h-14 rounded-full grid place-items-center ${isLocked ? 'bg-red-100 text-red-700' : 'bg-cream text-terracotta'}`}>
            {isLocked ? <ShieldAlert size={26} /> : needsSetup ? <KeyRound size={25} /> : <LockKeyhole size={25} />}
          </span>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="btn btn-outline !min-h-9 !px-3 text-xs"
          >
            <LogOut size={14} />Quitter
          </button>
        </div>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-terracotta">{spaceLabel}</p>
          <h1 className="font-display text-4xl font-bold mt-1">
            {needsSetup ? 'Créer votre code PIN' : 'Code PIN requis'}
          </h1>
          <p className="text-sm text-muted mt-1.5">
            {needsSetup
              ? 'Première connexion : choisissez un code PIN personnel à 6 chiffres pour protéger cet espace.'
              : 'Saisissez votre code PIN à 6 chiffres pour accéder à cet espace.'}
          </p>
        </div>

        {isLocked && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900 space-y-1">
            <p className="font-bold">Accès temporairement bloqué (3 tentatives erronées).</p>
            <p>
              Une alerte a été enregistrée dans l’historique d’audit.
              {formatLockTime(lockedUntil) ? ` Réessayez après ${formatLockTime(lockedUntil)}.` : ' Réessayez dans 15 minutes.'}
            </p>
          </div>
        )}

        {needsSetup ? (
          <form onSubmit={(e) => void handleSetup(e)} className="space-y-4">
            <PinInput label="Nouveau code PIN (6 chiffres)" value={pin} onChange={setPin} disabled={busy} autoFocus />
            <PinInput label="Confirmer le code PIN" value={pinConfirm} onChange={setPinConfirm} disabled={busy} />
            {error && <p className="text-sm text-terracotta font-semibold" role="alert">{error}</p>}
            <button type="submit" disabled={busy || pin.length !== 6 || pinConfirm.length !== 6} className="btn btn-primary w-full">
              <Check size={17} />{busy ? 'Enregistrement…' : 'Enregistrer et entrer'}
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => void handleVerify(e)} className="space-y-4">
            <PinInput label="Code PIN (6 chiffres)" value={pin} onChange={setPin} disabled={busy || isLocked} autoFocus />
            {error && <p className="text-sm text-terracotta font-semibold" role="alert">{error}</p>}
            <button type="submit" disabled={busy || isLocked || pin.length !== 6} className="btn btn-primary w-full">
              <LockKeyhole size={17} />{busy ? 'Vérification…' : 'Déverrouiller'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

/**
 * Modal de modification du code PIN en 2 étapes :
 * 1) Ancien code PIN (vérifié côté serveur — 3 essais max avant blocage 15 min)
 * 2) Nouveau code PIN saisi 2 fois (confirmation)
 */
export function ChangePinModal({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const [step, setStep] = useState<'old' | 'new'>('old')
  const [oldPin, setOldPin] = useState('')
  const [newPin, setNewPin] = useState('')
  const [newPinConfirm, setNewPinConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [lockedUntil, setLockedUntil] = useState<string | null>(null)

  const submitOld = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!PIN_REGEX.test(oldPin)) {
      setError('Saisissez votre ancien code PIN à 6 chiffres.')
      return
    }
    setBusy(true)
    try {
      const res = await verifyAdminPin(oldPin)
      if (!res.ok) {
        setOldPin('')
        if (res.locked) setLockedUntil(res.lockedUntil ?? null)
        setError(res.error ?? 'Ancien code PIN incorrect.')
        return
      }
      setError('')
      setStep('new')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Vérification impossible.')
    } finally {
      setBusy(false)
    }
  }

  const submitNew = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!PIN_REGEX.test(newPin)) {
      setError('Le nouveau code PIN doit contenir exactement 6 chiffres.')
      return
    }
    if (newPin !== newPinConfirm) {
      setError('Les deux nouveaux codes PIN ne correspondent pas.')
      return
    }
    setBusy(true)
    try {
      const res = await changeAdminPin(oldPin, newPin)
      if (!res.ok) {
        if (res.locked) setLockedUntil(res.lockedUntil ?? null)
        setError(res.error ?? 'Modification impossible.')
        return
      }
      toast.success('Votre code PIN a été modifié.')
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Modification impossible.')
    } finally {
      setBusy(false)
    }
  }

  const isLocked = Boolean(lockedUntil)

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[140] h-dvh w-full bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Modifier le code PIN"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-sm bg-ivory border border-line rounded-[28px] p-6 shadow-2xl space-y-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="chip bg-cream text-terracotta">
                {step === 'old' ? 'Étape 1 / 2' : 'Étape 2 / 2'}
              </p>
              <h3 className="font-display text-3xl font-bold mt-2">
                {step === 'old' ? 'Ancien code PIN' : 'Nouveau code PIN'}
              </h3>
            </div>
            <button type="button" onClick={onClose} aria-label="Fermer" className="w-10 h-10 rounded-full grid place-items-center hover:bg-cream cursor-pointer">
              <X size={19} />
            </button>
          </div>

          {isLocked && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
              3 mauvais codes PIN : modification bloquée 15 min et alerte transmise à l’historique d’audit.
              {formatLockTime(lockedUntil) ? ` Réessayez après ${formatLockTime(lockedUntil)}.` : ''}
            </div>
          )}

          {step === 'old' ? (
            <form onSubmit={(e) => void submitOld(e)} className="space-y-4">
              <p className="text-xs text-muted">
                Confirmez d’abord votre ancien code PIN pour passer à la saisie du nouveau.
              </p>
              <PinInput label="Ancien code PIN (6 chiffres)" value={oldPin} onChange={setOldPin} disabled={busy || isLocked} autoFocus />
              {error && <p className="text-xs text-terracotta font-semibold" role="alert">{error}</p>}
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="btn btn-outline text-sm" onClick={onClose}>Annuler</button>
                <button type="submit" disabled={busy || isLocked || oldPin.length !== 6} className="btn btn-primary text-sm">
                  {busy ? 'Vérification…' : 'Continuer'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={(e) => void submitNew(e)} className="space-y-4">
              <p className="text-xs text-muted">
                Ancien PIN confirmé. Saisissez maintenant votre nouveau code PIN à 6 chiffres deux fois.
              </p>
              <PinInput label="Nouveau code PIN (6 chiffres)" value={newPin} onChange={setNewPin} disabled={busy} autoFocus />
              <PinInput label="Confirmer le nouveau code PIN" value={newPinConfirm} onChange={setNewPinConfirm} disabled={busy} />
              {error && <p className="text-xs text-terracotta font-semibold" role="alert">{error}</p>}
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="btn btn-outline text-sm" onClick={onClose}>Annuler</button>
                <button type="submit" disabled={busy || newPin.length !== 6 || newPinConfirm.length !== 6} className="btn btn-primary text-sm">
                  {busy ? 'Enregistrement…' : 'Valider'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </ModalPortal>
  )
}
