import { useEffect, useRef, useState, type FormEvent } from 'react'
import { MessageCircle, RotateCcw, Send, Sparkles, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Settings } from '../lib/store'
import { waLink } from '../theme'
import AgossiAvatar from './AgossiAvatar'
import ModalPortal from './ModalPortal'
import { useSettings } from './SettingsContext'

interface ChatEntry {
  id: string
  role: 'user' | 'assistant'
  content: string
  suggestions?: string[]
}

const MAX_MESSAGE_LENGTH = 350
const MAX_SESSION_MESSAGES = 10
const SESSION_COUNT_KEY = 'famousoutfits_agossi_count'
const COOLDOWN_MS = 3000

const SUGGESTIONS = [
  'Comment commander une tenue ?',
  'Comment prendre mes mesures ?',
  'Comment contacter Mechide ?',
]

const FOLLOW_UP_SUGGESTIONS = [
  'Comment commander une tenue ?',
  'Comment prendre mes mesures ?',
  'Comment contacter Mechide ?',
  'Où voir les réalisations clientes ?',
]

function readSessionCount(): number {
  try {
    const n = Number(sessionStorage.getItem(SESSION_COUNT_KEY) ?? '0')
    return Number.isFinite(n) && n >= 0 ? n : 0
  } catch {
    return 0
  }
}

function normalizeQuery(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Réponses instantanées locales (0 appel Groq, 0 quota consommé)
 * pour les salutations et questions très fréquentes.
 */
function getInstantReply(
  raw: string,
  settings: Settings,
  askedQuestions: Set<string>,
): { content: string; suggestions?: string[] } | null {
  const q = normalizeQuery(raw)
  if (!q) return null

  const remainingSuggestions = (pool: string[]) => {
    const filtered = pool.filter((s) => !askedQuestions.has(normalizeQuery(s)))
    return (filtered.length > 0 ? filtered : SUGGESTIONS).slice(0, 3)
  }

  // Ne pas intercepter les questions qui mentionnent une référence ou un prix précis.
  const isSpecific = /\b(fo-|prix|combien|coute|coutent|tarif|disponible|dispo|taille|wax|tissu|coupe|couleur|rouge|bleu|vert|noir|blanc|rose|jaune|robe|jupe|chemise|haut|boubou|short|sac|bomba|agavo)\b/.test(q)

  if (/^(bonjour|bonsoir|salut|hello|coucou|hi|hey|bjr|bsr|cc|yo)(\s+(agossi|mechide|tout le monde|madame|la team))?$/.test(q)) {
    return {
      content: 'Bonjour ! Je suis ravie de vous accueillir chez FamousOutfits. Que souhaitez-vous savoir aujourd’hui ?',
      suggestions: remainingSuggestions(SUGGESTIONS),
    }
  }

  if (/^(merci|merci beaucoup|super merci|ok merci|d accord merci|parfait merci|au revoir|bye|a bientot|bonne journee|bonne soiree)(\s+(agossi|mechide))?$/.test(q)) {
    return {
      content: 'Avec grand plaisir ! Si vous avez besoin d’autre chose, voici quelques questions utiles :',
      suggestions: remainingSuggestions(FOLLOW_UP_SUGGESTIONS),
    }
  }

  if (!isSpecific && /(comment\s+(puis je\s+|je peux\s+|faire pour\s+)?commander|passer\s+(une\s+)?commande|comment\s+marche\s+le\s+panier|commander\s+sur\s+whatsapp)/.test(q)) {
    return {
      content: 'Pour commander, ajoutez simplement vos tenues favorites au panier (avec la variante et la taille), puis cliquez sur « Passer la commande (PDF) ». Envoyez ensuite ce PDF en privé à Mechide sur WhatsApp ou via les contacts de la page À propos pour confirmer.',
    }
  }

  if (!isSpecific && /(comment\s+prendre\s+mes\s+mesures|prise\s+de\s+mesures?|mesures?\s+a\s+distance|fiche\s+de\s+mesures?)/.test(q)) {
    return {
      content: 'Pas besoin de vous déplacer : Mechide peut vous envoyer une fiche de mesures (en lien privé, image ou PDF). Vous passez simplement chez un tailleur près de chez vous pour noter les mesures demandées (bomba, agavo, chemise, robe…), puis vous lui renvoyez le retour sur WhatsApp.',
    }
  }

  if (!isSpecific && /(ou\s+voir\s+les\s+realisations|realisations?\s+clientes?)/.test(q)) {
    return {
      content: 'Vous pouvez découvrir tous les modèles cousus pour nos clientes dans l’onglet Réalisations. Chaque carte propose plusieurs photos à faire glisser comme sur Instagram.',
    }
  }

  if (!isSpecific && /(comment\s+(contacter|joindre)|contacter\s+mechide|prendre\s+(un\s+)?(rendez vous|rdv)|numero\s+(de\s+telephone|whatsapp)|votre\s+whatsapp|votre\s+email)/.test(q)) {
    const parts: string[] = []
    if (settings.whatsapp) parts.push(`WhatsApp (+${settings.whatsapp.replace(/[^0-9]/g, '')})`)
    if (settings.phone) parts.push(`Téléphone (${settings.phone})`)
    if (settings.email) parts.push(`Email (${settings.email})`)
    const list = parts.length > 0 ? parts.join(', ') : 'les canaux indiqués sur la page À propos'
    return {
      content: `Vous pouvez contacter Mechide via ${list}. Vous trouverez aussi tous ses réseaux et le bouton « Prendre rendez-vous avec moi » sur la page À propos.`,
    }
  }

  return null
}

export default function AgossiChatDrawer({ onClose }: { onClose: () => void }) {
  const { settings } = useSettings()
  const [messages, setMessages] = useState<ChatEntry[]>([
    { id: 'welcome', role: 'assistant', content: settings.assistantWelcome, suggestions: SUGGESTIONS },
  ])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [sessionCount, setSessionCount] = useState<number>(readSessionCount)
  const [cooldownUntil, setCooldownUntil] = useState(0)
  const [error, setError] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const replyCacheRef = useRef<Map<string, string>>(new Map())
  const typingTimerRef = useRef<number | null>(null)

  const limitReached = sessionCount >= MAX_SESSION_MESSAGES

  useEffect(() => {
    return () => {
      if (typingTimerRef.current !== null) window.clearTimeout(typingTimerRef.current)
    }
  }, [])

  const replyWithTyping = (content: string, suggestions?: string[], delayMs = 650) => {
    setBusy(true)
    if (typingTimerRef.current !== null) window.clearTimeout(typingTimerRef.current)
    typingTimerRef.current = window.setTimeout(() => {
      typingTimerRef.current = null
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: 'assistant', content, suggestions },
      ])
      setBusy(false)
    }, delayMs)
  }

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, busy])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const sendMessage = async (text: string) => {
    const clean = text.trim().slice(0, MAX_MESSAGE_LENGTH)
    if (!clean || busy) return
    setError('')

    const userEntry: ChatEntry = { id: crypto.randomUUID(), role: 'user', content: clean }
    const nextHistory = [...messages, userEntry]
    setMessages(nextHistory)
    setDraft('')

    // 1. Réponse instantanée gratuite (salutations & FAQ) — 0 appel Groq, avec animation d'écriture.
    const askedQuestions = new Set(
      nextHistory
        .filter((item) => item.role === 'user')
        .map((item) => normalizeQuery(item.content)),
    )
    const instant = getInstantReply(clean, settings, askedQuestions)
    if (instant) {
      replyWithTyping(instant.content, instant.suggestions, 650)
      return
    }

    // 2. Cache de session pour éviter de consommer du quota sur une question déjà posée.
    const cacheKey = normalizeQuery(clean)
    const cachedReply = replyCacheRef.current.get(cacheKey)
    if (cachedReply) {
      replyWithTyping(cachedReply, undefined, 500)
      return
    }

    if (limitReached) {
      setError('Vous avez atteint la limite de cette session (10 questions IA). Écrivez directement à Mechide sur WhatsApp pour continuer.')
      return
    }
    if (Date.now() < cooldownUntil) {
      setError('Patientez quelques secondes avant d’envoyer un autre message.')
      return
    }

    if (!navigator.onLine) {
      replyWithTyping(
        'Vous semblez hors ligne pour le moment. Dès que votre connexion revient, je pourrai vous répondre — ou vous pouvez écrire directement à Mechide sur WhatsApp.',
        undefined,
        450,
      )
      return
    }

    if (!supabase) {
      setError('Agossi n’est pas encore connectée. Contactez l’atelier directement sur WhatsApp.')
      return
    }

    setBusy(true)
    setCooldownUntil(Date.now() + COOLDOWN_MS)
    try {
      const payload = nextHistory
        .filter((item) => item.id !== 'welcome')
        .slice(-6)
        .map(({ role, content }) => ({ role, content }))

      const { data, error: invokeError } = await supabase.functions.invoke('agossi-chat', {
        body: { messages: payload },
      })

      if (invokeError) {
        throw new Error(invokeError.message || 'Agossi est momentanément indisponible.')
      }

      const reply = (data as { reply?: string; error?: string } | null)
      if (reply?.error) throw new Error(reply.error)
      if (!reply?.reply) throw new Error('Réponse vide reçue d’Agossi.')

      replyCacheRef.current.set(cacheKey, reply.reply)

      const nextCount = sessionCount + 1
      setSessionCount(nextCount)
      try { sessionStorage.setItem(SESSION_COUNT_KEY, String(nextCount)) } catch { /* ignore */ }

      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: 'assistant', content: reply.reply! },
      ])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Agossi est momentanément hors ligne. Contactez Mechide sur WhatsApp.')
    } finally {
      setBusy(false)
    }
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    void sendMessage(draft)
  }

  const reset = () => {
    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current)
      typingTimerRef.current = null
    }
    setBusy(false)
    setMessages([{ id: 'welcome', role: 'assistant', content: settings.assistantWelcome, suggestions: SUGGESTIONS }])
    setError('')
  }

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[120] h-dvh w-full bg-black/55 backdrop-blur-xs flex items-center justify-center sm:items-end sm:justify-end p-3 sm:p-5 box-border"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Discuter avec Agossi, l’assistante de Mechide"
      >
        <div
          className="w-full max-w-[420px] mx-auto sm:mx-0 h-[min(82dvh,600px)] max-h-[82dvh] bg-surface border border-line rounded-[28px] shadow-2xl flex flex-col overflow-hidden"
          onClick={(event) => event.stopPropagation()}
        >
        <header className="surface-contrast px-4 py-3.5 flex items-center gap-3 shrink-0">
          <AgossiAvatar size={46} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="font-display text-2xl font-bold leading-none">Agossi</h2>
              <Sparkles size={14} className="text-rose" />
            </div>
            <p className="text-xs opacity-80 mt-0.5 truncate">Assistante de Mechide · FamousOutfits</p>
          </div>
          <button
            type="button"
            onClick={reset}
            aria-label="Nouvelle conversation"
            title="Recommencer"
            className="w-11 h-11 rounded-full grid place-items-center hover:bg-white/15 transition cursor-pointer"
          >
            <RotateCcw size={18} />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le chat Agossi"
            className="w-11 h-11 rounded-full grid place-items-center bg-white/15 hover:bg-white/25 transition cursor-pointer shrink-0"
          >
            <X size={20} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-ivory">
          {messages.map((item, idx) => (
            <div key={item.id} className="space-y-2">
              <div className={`flex gap-2.5 ${item.role === 'user' ? 'justify-end' : 'justify-start items-end'}`}>
                {item.role === 'assistant' && <AgossiAvatar size={30} />}
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    item.role === 'user'
                      ? 'chat-bubble-user bg-terracotta text-white rounded-br-md'
                      : 'bg-surface border border-line text-ink rounded-bl-md'
                  }`}
                >
                  {item.content}
                </div>
              </div>

              {item.role === 'assistant' && item.suggestions && item.suggestions.length > 0 && idx === messages.length - 1 && !busy && (
                <div className="flex flex-wrap gap-2 pl-10">
                  {item.suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void sendMessage(suggestion)}
                      className="min-h-9 px-3 rounded-full border border-line bg-surface text-xs font-semibold text-ink hover:border-terracotta hover:text-terracotta transition cursor-pointer"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {busy && (
            <div className="flex items-end gap-2.5 animate-fade-up" role="status" aria-live="polite" aria-label="Agossi est en train d’écrire">
              <AgossiAvatar size={30} />
              <div className="bg-surface border border-line rounded-2xl rounded-bl-md px-4 py-3.5 flex items-center gap-1.5 shadow-xs">
                <span className="typing-dot w-2 h-2 rounded-full bg-terracotta" style={{ animationDelay: '0ms' }} />
                <span className="typing-dot w-2 h-2 rounded-full bg-terracotta" style={{ animationDelay: '180ms' }} />
                <span className="typing-dot w-2 h-2 rounded-full bg-terracotta" style={{ animationDelay: '360ms' }} />
              </div>
            </div>
          )}

          {error && (
            <div className="bg-cream border border-line rounded-2xl p-3 text-xs text-ink space-y-2" role="alert">
              <p>{error}</p>
              {settings.whatsapp && (
                <a
                  href={waLink(settings.whatsapp, 'Bonjour FamousOutfits ! J’ai une question pour l’atelier.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-bold text-terracotta underline underline-offset-4"
                >
                  <MessageCircle size={14} />
                  Écrire sur WhatsApp
                </a>
              )}
            </div>
          )}

          <div ref={endRef} />
        </div>

        <form onSubmit={handleSubmit} className="p-3 border-t border-line bg-surface space-y-1.5 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={draft}
              maxLength={MAX_MESSAGE_LENGTH}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={limitReached ? 'Limite de session atteinte' : 'Posez une question à Agossi…'}
              aria-label="Message pour Agossi"
              className="input !min-h-11 !py-2 !rounded-full text-sm flex-1"
              disabled={busy || limitReached}
            />
            <button
              type="submit"
              disabled={busy || limitReached || !draft.trim()}
              aria-label="Envoyer le message"
              className="btn btn-primary !p-0 w-11 h-11 shrink-0 disabled:opacity-45"
            >
              <Send size={17} />
            </button>
          </div>
          <div className="flex items-center justify-between px-2 text-[10px] text-muted">
            <span>{Math.max(0, MAX_SESSION_MESSAGES - sessionCount)} question(s) restante(s)</span>
            {draft.length > 260 && <span>{draft.length}/{MAX_MESSAGE_LENGTH}</span>}
          </div>
        </form>
      </div>
    </div>
    </ModalPortal>
  )
}
