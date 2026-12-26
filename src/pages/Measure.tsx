import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Download, FileText, Ruler, Send, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import MeasureDiagram from '../components/MeasureDiagram'
import { useSettings } from '../components/SettingsContext'
import SupabaseNotice from '../components/SupabaseNotice'
import { GARMENT_LABELS, MEASURES_BY_GARMENT } from '../config/measures'
import { usePageMeta } from '../lib/meta'
import { downloadTicketPdf } from '../lib/pdf'
import { fetchTicketByToken, loadDraft, saveDraft, submitTicketMeasurements, type PublicTicket } from '../lib/store'
import { isSupabaseConfigured } from '../lib/supabase'
import { waLink } from '../theme'

export default function Measure() {
  const { token = '' } = useParams()
  return <MeasureContent key={token} token={token} />
}

function MeasureContent({ token }: { token: string }) {
  usePageMeta('Mesures — FamousOutfits', { noindex: true })
  const { settings } = useSettings()
  const [ticket, setTicket] = useState<PublicTicket | null>(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [values, setValues] = useState<Record<string, string>>(() => loadDraft(token))
  const [step, setStep] = useState(0)
  const [phase, setPhase] = useState<'form' | 'recap' | 'sent'>('form')
  const [sending, setSending] = useState(false)
  const [submittedAt, setSubmittedAt] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured || !token) {
      setLoading(false)
      return
    }
    let active = true
    fetchTicketByToken(token)
      .then((data) => { if (active) setTicket(data) })
      .catch(() => { if (active) setTicket(null) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [token])

  if (!isSupabaseConfigured) return <div className="min-h-screen bg-ivory p-4"><SupabaseNotice /></div>

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory grid place-items-center" role="status" aria-label="Chargement">
        <span className="w-9 h-9 rounded-full border-2 border-rose border-t-terracotta animate-spin" />
      </div>
    )
  }

  if (!ticket) {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center p-6">
        <div className="card p-8 max-w-md text-center animate-fade-up space-y-4">
          <span className="w-14 h-14 rounded-full bg-cream text-terracotta grid place-items-center mx-auto">
            <AlertCircle size={26} />
          </span>
          <h1 className="font-display text-3xl font-bold">Lien de mesure indisponible</h1>
          <p className="text-muted text-sm leading-relaxed">
            Ce lien est expiré après 14 jours, déjà envoyé, ou invalide. Demandez un nouveau lien à l’atelier.
          </p>
          {settings.whatsapp && (
            <a
              className="btn btn-wa w-full"
              href={waLink(settings.whatsapp, 'Bonjour FamousOutfits ! J’ai besoin d’un nouveau lien de mesures.')}
              target="_blank"
              rel="noopener noreferrer"
            >
              Contacter l’atelier
            </a>
          )}
        </div>
      </div>
    )
  }

  const measures = ticket.fields.length > 0 ? ticket.fields : (MEASURES_BY_GARMENT[ticket.garment] || [])
  if (measures.length === 0) {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center p-6">
        <div className="card p-8 max-w-md text-center space-y-3">
          <FileText className="mx-auto text-terracotta" />
          <h1 className="font-display text-3xl font-bold">Format à compléter</h1>
          <p className="text-muted text-sm">L’atelier doit ajouter au moins une mesure à ce ticket.</p>
        </div>
      </div>
    )
  }

  const current = measures[Math.min(step, measures.length - 1)]
  const progress = phase === 'form' ? ((step + 1) / (measures.length + 1)) * 100 : 100
  const garmentLabel = GARMENT_LABELS[ticket.garment] || ticket.formatName

  const parseMeasure = (raw: string | undefined): number | null => {
    if (!raw) return null
    const normalized = raw.trim().replace(',', '.')
    if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null
    const n = Number(normalized)
    return Number.isFinite(n) && n > 0 && n <= 400 ? n : null
  }

  const change = (value: string) => {
    const nextValues = { ...values, [current.id]: value }
    setValues(nextValues)
    saveDraft(token, nextValues)
    setError('')
  }

  const next = () => {
    const parsed = parseMeasure(values[current.id])
    if (parsed === null) {
      setError('Entrez une valeur valide entre 0,1 et 400 cm (max 2 décimales).')
      return
    }
    if (step < measures.length - 1) {
      setStep(step + 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      setPhase('recap')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const back = () => {
    if (step > 0) {
      setStep(step - 1)
      setError('')
    }
  }

  const send = async () => {
    setError('')
    const cleanValues: Record<string, string> = {}
    for (const measure of measures) {
      const parsed = parseMeasure(values[measure.id])
      if (parsed === null) {
        setError(`La mesure « ${measure.label} » est invalide.`)
        return
      }
      cleanValues[measure.id] = String(parsed)
    }

    setSending(true)
    try {
      const ok = await submitTicketMeasurements(token, cleanValues)
      if (!ok) {
        setError('Ce lien vient d’expirer ou a déjà été utilisé.')
        return
      }
      setValues(cleanValues)
      setSubmittedAt(new Date().toISOString())
      setPhase('sent')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Envoi impossible. Réessayez.')
    } finally {
      setSending(false)
    }
  }

  const pdfPayload = {
    client: ticket.client,
    sexe: ticket.sexe,
    garment: ticket.garment,
    formatName: ticket.formatName,
    fields: measures,
    submittedAt,
    declared: values,
  }

  if (phase === 'sent') {
    return (
      <div className="min-h-screen bg-ivory py-8 px-4">
        <div className="max-w-xl mx-auto space-y-5 animate-fade-up">
          <div className="text-center">
            <CheckCircle2 className="mx-auto text-green-600" size={56} strokeWidth={1.5} />
            <h1 className="font-display text-4xl font-bold mt-4">Mesures envoyées</h1>
            <p className="text-muted mt-2 text-sm">
              Merci {ticket.client}. Vos mesures ont bien été transmises à l’atelier.
            </p>
          </div>
          <div className="card p-5">
            <div className="flex justify-between items-center gap-3">
              <h2 className="font-display text-2xl font-bold">Récapitulatif</h2>
              <span className="chip bg-green-100 text-green-800">Envoyé</span>
            </div>
            <p className="text-sm text-muted mt-1">{ticket.client} · {ticket.sexe} · {ticket.formatName}</p>
            <dl className="mt-4 divide-y divide-line">
              {measures.map((m) => (
                <div key={m.id} className="py-2 flex justify-between gap-4 text-sm">
                  <dt className="text-muted">{m.label}</dt>
                  <dd className="font-semibold">{values[m.id]} cm</dd>
                </div>
              ))}
            </dl>
          </div>
          <button type="button" className="btn btn-primary w-full" onClick={() => downloadTicketPdf(pdfPayload)}>
            <Download size={17} />
            Télécharger le PDF
          </button>
          <p className="text-xs text-muted text-center">
            Conservez ce PDF maintenant : le lien privé expire après l’envoi.
          </p>
        </div>
      </div>
    )
  }

  if (phase === 'recap') {
    return (
      <div className="min-h-screen bg-ivory py-8 px-4">
        <div className="max-w-xl mx-auto space-y-5 animate-fade-up">
          <div>
            <p className="chip bg-cream text-terracotta">Dernière étape</p>
            <h1 className="font-display text-4xl font-bold mt-3">Vérifiez vos mesures</h1>
            <p className="text-muted mt-2 text-sm">{ticket.client} · {ticket.sexe} · {ticket.formatName} · en cm</p>
          </div>
          <div className="card p-5">
            <dl className="divide-y divide-line">
              {measures.map((m) => (
                <div key={m.id} className="py-2.5 flex justify-between gap-4 text-sm">
                  <dt className="text-muted">{m.label}</dt>
                  <dd className="font-semibold">{values[m.id] || '—'} cm</dd>
                </div>
              ))}
            </dl>
          </div>
          {error && <p className="text-sm text-terracotta bg-cream p-3 rounded-xl" role="alert">{error}</p>}
          <button type="button" className="btn btn-primary w-full" disabled={sending} onClick={() => void send()}>
            <Send size={17} />
            {sending ? 'Envoi en cours…' : 'Envoyer à l’atelier'}
          </button>
          <button
            type="button"
            className="btn btn-outline w-full"
            disabled={sending}
            onClick={() => { setPhase('form'); setStep(measures.length - 1) }}
          >
            Modifier mes réponses
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-ivory py-6 px-4">
      <div className="max-w-xl mx-auto space-y-5 animate-fade-up">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-terracotta">FamousOutfits</p>
            <h1 className="font-display text-3xl font-bold">Prise de mesures</h1>
          </div>
          <span className="chip bg-cream text-terracotta shrink-0">{step + 1} / {measures.length}</span>
        </div>

        <div className="h-2 bg-cream rounded-full overflow-hidden">
          <div className="h-full bg-terracotta transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>

        <div className="card p-4 bg-cream/70 border-0">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-full bg-surface text-terracotta grid place-items-center shrink-0">
              <UserRound size={19} />
            </span>
            <div>
              <p className="font-semibold text-sm">{ticket.client} · {ticket.sexe}</p>
              <p className="text-xs text-muted mt-1">{garmentLabel} · format « {ticket.formatName} »</p>
            </div>
          </div>
        </div>

        <MeasureDiagram zone={current.zone} />

        <div className="card p-5">
          <label htmlFor="measure" className="font-display text-3xl font-bold block">{current.label}</label>
          <p className="text-sm text-muted mt-1">{current.hint}</p>
          <div className="relative mt-4">
            <input
              id="measure"
              key={current.id}
              type="text"
              inputMode="decimal"
              placeholder="Ex. 96"
              className="input !text-2xl !font-bold !pr-14"
              value={values[current.id] ?? ''}
              onChange={(event) => change(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') next() }}
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-muted font-semibold">cm</span>
          </div>
          {error && <p className="text-terracotta text-sm mt-2" role="alert">{error}</p>}
        </div>

        <div className={`grid gap-3 ${step > 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {step > 0 && (
            <button type="button" className="btn btn-outline" onClick={back}>
              <ArrowLeft size={16} />
              Précédent
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={next}>
            {step === measures.length - 1 ? 'Vérifier' : 'Suivant'}
            <ArrowRight size={16} />
          </button>
        </div>

        <p className="text-xs text-muted text-center flex items-center justify-center gap-1.5">
          <Ruler size={14} />
          Tu peux passer chez un tailleur près de chez toi pour t’aider. Brouillon sauvegardé sur cet appareil.
        </p>
      </div>
    </div>
  )
}
