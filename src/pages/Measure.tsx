import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Download, FileText, Ruler, Send, UserRound } from 'lucide-react'
import MeasureDiagram from '../components/MeasureDiagram'
import { GARMENT_LABELS, MEASURES_BY_GARMENT } from '../config/measures'
import { downloadTicketPdf } from '../lib/pdf'
import { store, type Ticket } from '../lib/store'
import { waLink } from '../theme'

export default function Measure() {
  const { token = '' } = useParams()
  const initial = useMemo(() => store.getTicket(token), [token])
  const [ticket, setTicket] = useState<Ticket | null>(initial)
  const [values, setValues] = useState<Record<string, string>>(() => store.draft(token))
  const [step, setStep] = useState(0)
  const [phase, setPhase] = useState<'form' | 'recap' | 'sent'>('form')
  const [error, setError] = useState('')

  useEffect(() => {
    const previousTitle = document.title
    let meta = document.querySelector('meta[name="robots"]')
    const created = !meta
    if (!meta) {
      meta = document.createElement('meta')
      meta.setAttribute('name', 'robots')
      document.head.appendChild(meta)
    }
    const previousContent = meta.getAttribute('content')
    document.title = 'Mesures — FamousOutfits'
    meta.setAttribute('content', 'noindex, nofollow')
    return () => {
      document.title = previousTitle
      if (created) meta?.remove()
      else if (previousContent !== null) meta?.setAttribute('content', previousContent)
    }
  }, [])

  if (!ticket) {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center p-6">
        <div className="card p-8 max-w-md text-center animate-fade-up">
          <span className="w-14 h-14 rounded-full bg-cream text-terracotta grid place-items-center mx-auto"><AlertCircle size={26} /></span>
          <h1 className="font-display text-3xl font-bold mt-4">Lien de mesure indisponible</h1>
          <p className="text-muted mt-3 text-sm leading-relaxed">Ce lien est expiré après 14 jours, après l’envoi, ou le ticket n’existe pas. Demandez un nouveau lien à l’atelier.</p>
          <a className="btn btn-wa w-full mt-5" href={waLink(store.settings.whatsapp, 'Bonjour FamousOutfits ! J’ai besoin d’un nouveau lien de mesures.')} target="_blank" rel="noreferrer">Contacter l’atelier</a>
        </div>
      </div>
    )
  }

  const measures = ticket.fields.length > 0 ? ticket.fields : (MEASURES_BY_GARMENT[ticket.garment] || [])
  if (measures.length === 0) {
    return <div className="min-h-screen bg-ivory flex items-center justify-center p-6"><div className="card p-8 max-w-md text-center"><FileText className="mx-auto text-terracotta" /><h1 className="font-display text-3xl font-bold mt-3">Format à compléter</h1><p className="text-muted mt-3 text-sm">L’atelier doit ajouter au moins une mesure à ce ticket.</p></div></div>
  }
  const current = measures[Math.min(step, measures.length - 1)]
  const progress = phase === 'form' ? ((step + 1) / (measures.length + 1)) * 100 : 100
  const garmentLabel = GARMENT_LABELS[ticket.garment] || ticket.formatName

  const change = (value: string) => {
    const next = { ...values, [current.id]: value }
    setValues(next)
    store.saveDraft(token, next)
    setError('')
  }
  const next = () => {
    if (!values[current.id]?.trim()) { setError('Veuillez renseigner cette mesure en centimètres.'); return }
    if (step < measures.length - 1) { setStep(step + 1); window.scrollTo({ top: 0, behavior: 'smooth' }) }
    else { setPhase('recap'); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  }
  const back = () => { if (step > 0) { setStep(step - 1); setError('') } else setPhase('form') }
  const send = () => {
    store.submitTicket(token, values)
    const sent = store.getTicketAny(token)
    if (sent) setTicket(sent)
    setPhase('sent')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (phase === 'sent' && ticket) {
    return (
      <div className="min-h-screen bg-ivory py-8 px-4">
        <div className="max-w-xl mx-auto space-y-5 animate-fade-up">
          <div className="text-center">
            <CheckCircle2 className="mx-auto text-green-700" size={56} strokeWidth={1.5} />
            <h1 className="font-display text-4xl font-bold mt-4">Mesures envoyées</h1>
            <p className="text-muted mt-2">Merci {ticket.client}. L’atelier pourra contrôler vos valeurs dans son espace administratrice.</p>
          </div>
          <div className="card p-5">
            <div className="flex justify-between items-center gap-3">
              <h2 className="font-display text-2xl font-bold">Récapitulatif</h2>
              <span className="chip bg-green-100 text-green-800">Rempli</span>
            </div>
            <p className="text-sm text-muted mt-1">{ticket.client} · {ticket.sexe} · {ticket.formatName}</p>
            <dl className="mt-4 divide-y divide-stone-200">
              {measures.map((m) => <div key={m.id} className="py-2 flex justify-between gap-4 text-sm"><dt className="text-muted">{m.label}</dt><dd className="font-semibold">{values[m.id]} cm</dd></div>)}
            </dl>
          </div>
          <button className="btn btn-primary w-full" onClick={() => downloadTicketPdf(ticket)}><Download size={17} />Télécharger le PDF</button>
          <p className="text-xs text-muted text-center">Le PDF contient une colonne « Déclaré » et une colonne vide « Réel » pour le tailleur.</p>
          <div className="card p-4 bg-cream text-xs text-muted">Mode démonstration : les données sont conservées localement sur cet appareil. En production, elles seront transmises via les fonctions Supabase sécurisées.</div>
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
            <p className="text-muted mt-2 text-sm">{ticket.client} · {ticket.sexe} · {ticket.formatName} · valeurs en cm</p>
          </div>
          <div className="card p-5">
            <dl className="divide-y divide-stone-200">
              {measures.map((m) => <div key={m.id} className="py-2.5 flex justify-between gap-4 text-sm"><dt className="text-muted">{m.label}</dt><dd className="font-semibold">{values[m.id] || '—'} cm</dd></div>)}
            </dl>
          </div>
          <button className="btn btn-primary w-full" onClick={send}><Send size={17} />Envoyer à l’atelier</button>
          <button className="btn btn-outline w-full" onClick={() => { setPhase('form'); setStep(measures.length - 1) }}>Modifier mes réponses</button>
          <p className="text-xs text-muted text-center">Après l’envoi, ce lien privé expire. Vous pourrez toujours télécharger votre PDF.</p>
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
        <div className="h-2 bg-stone-200 rounded-full overflow-hidden"><div className="h-full bg-terracotta transition-all" style={{ width: `${progress}%` }} /></div>
        <div className="card p-4 bg-cream/70 border-0">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-full bg-white text-terracotta grid place-items-center shrink-0"><UserRound size={19} /></span>
            <div><p className="font-semibold text-sm">{ticket.client} · {ticket.sexe}</p><p className="text-xs text-muted mt-1">{garmentLabel} · format « {ticket.formatName} »</p></div>
          </div>
        </div>

        <MeasureDiagram zone={current.zone} />
        <div className="card p-5">
          <label htmlFor="measure" className="font-display text-3xl font-bold block">{current.label}</label>
          <p className="text-sm text-muted mt-1">{current.hint}</p>
          <div className="relative mt-4">
            <input
              id="measure"
              autoFocus
              type="number"
              inputMode="decimal"
              min="0"
              step="0.1"
              placeholder="Ex. 96"
              className="input !text-2xl !font-bold !pr-14"
              value={values[current.id] ?? ''}
              onChange={(e) => change(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') next() }}
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-muted font-semibold">cm</span>
          </div>
          {error && <p className="text-terracotta text-sm mt-2" role="alert">{error}</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button className="btn btn-outline" onClick={back}><ArrowLeft size={16} />{step === 0 ? 'Retour' : 'Précédent'}</button>
          <button className="btn btn-primary" onClick={next}>{step === measures.length - 1 ? 'Vérifier' : 'Suivant'}<ArrowRight size={16} /></button>
        </div>
        <p className="text-xs text-muted text-center flex items-center justify-center gap-1.5"><Ruler size={14} />Votre progression est sauvegardée sur ce téléphone. Mesurez sans serrer le mètre.</p>
      </div>
    </div>
  )
}
