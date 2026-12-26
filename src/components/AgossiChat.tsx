import { useEffect, useRef, useState, type FormEvent } from 'react'
import { MessageCircle, RotateCcw, Send, Sparkles, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { waLink } from '../theme'
import AgossiAvatar from './AgossiAvatar'
import ModalPortal from './ModalPortal'
import { useSettings } from './SettingsContext'

interface ChatEntry {
  id: string
  role: 'user' | 'assistant'
  content: string
}

const SUGGESTIONS = [
  'Quelles tenues sont disponibles ?',
  'Comment prendre mes mesures ?',
  'Comment commander sur WhatsApp ?',
]

export default function AgossiChatDrawer({ onClose }: { onClose: () => void }) {
  const { settings } = useSettings()
  const [messages, setMessages] = useState<ChatEntry[]>([
    { id: 'welcome', role: 'assistant', content: settings.assistantWelcome },
  ])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, busy])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    inputRef.current?.focus()
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const sendMessage = async (text: string) => {
    const clean = text.trim()
    if (!clean || busy) return
    setError('')

    const userEntry: ChatEntry = { id: crypto.randomUUID(), role: 'user', content: clean }
    const nextHistory = [...messages, userEntry]
    setMessages(nextHistory)
    setDraft('')

    if (!supabase) {
      setError('Agossi sera disponible dès que Supabase sera connecté.')
      return
    }

    setBusy(true)
    try {
      const payload = nextHistory
        .filter((item) => item.id !== 'welcome')
        .slice(-10)
        .map(({ role, content }) => ({ role, content }))

      const { data, error: invokeError } = await supabase.functions.invoke('agossi-chat', {
        body: { messages: payload },
      })

      if (invokeError) {
        throw new Error(invokeError.message || 'Agossi n’a pas pu répondre.')
      }

      const reply = (data as { reply?: string; error?: string } | null)
      if (reply?.error) throw new Error(reply.error)
      if (!reply?.reply) throw new Error('Réponse vide reçue d’Agossi.')

      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: 'assistant', content: reply.reply! },
      ])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erreur de communication avec Agossi.')
    } finally {
      setBusy(false)
    }
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    void sendMessage(draft)
  }

  const reset = () => {
    setMessages([{ id: 'welcome', role: 'assistant', content: settings.assistantWelcome }])
    setError('')
  }

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[110] h-dvh w-screen bg-black/50 backdrop-blur-xs flex items-end sm:justify-end p-0 sm:p-5"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Discuter avec Agossi, l’assistante de Mechide"
      >
        <div
          className="w-full sm:w-[400px] h-[min(86dvh,620px)] bg-surface border border-line rounded-t-[28px] sm:rounded-[28px] shadow-2xl flex flex-col overflow-hidden animate-fade-up"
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
            className="w-11 h-11 rounded-full grid place-items-center hover:bg-white/15 transition cursor-pointer"
          >
            <X size={20} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-ivory">
          {messages.map((item) => (
            <div
              key={item.id}
              className={`flex gap-2.5 ${item.role === 'user' ? 'justify-end' : 'justify-start items-end'}`}
            >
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
          ))}

          {messages.length === 1 && !busy && (
            <div className="flex flex-wrap gap-2 pt-1">
              {SUGGESTIONS.map((suggestion) => (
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

          {busy && (
            <div className="flex items-end gap-2.5">
              <AgossiAvatar size={30} />
              <div className="bg-surface border border-line rounded-2xl rounded-bl-md px-4 py-3 flex items-center gap-1.5" aria-label="Agossi réfléchit">
                <span className="w-2 h-2 rounded-full bg-terracotta/70 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 rounded-full bg-terracotta/70 animate-bounce" style={{ animationDelay: '120ms' }} />
                <span className="w-2 h-2 rounded-full bg-terracotta/70 animate-bounce" style={{ animationDelay: '240ms' }} />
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

        <form onSubmit={handleSubmit} className="p-3 border-t border-line bg-surface flex items-center gap-2 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <input
            ref={inputRef}
            type="text"
            value={draft}
            maxLength={700}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Posez une question à Agossi…"
            aria-label="Message pour Agossi"
            className="input !min-h-11 !py-2 !rounded-full text-sm flex-1"
            disabled={busy}
          />
          <button
            type="submit"
            disabled={busy || !draft.trim()}
            aria-label="Envoyer le message"
            className="btn btn-primary !p-0 w-11 h-11 shrink-0 disabled:opacity-45"
          >
            <Send size={17} />
          </button>
        </form>
      </div>
    </div>
    </ModalPortal>
  )
}
