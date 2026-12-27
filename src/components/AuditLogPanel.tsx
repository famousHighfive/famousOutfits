import { ClipboardList, History, RefreshCw, Search, ShieldAlert, ShieldCheck, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { fetchAuditLogs, type AuditLogEntry } from '../lib/store'
import { useToast } from './ToastProvider'

const ACTION_META: Record<string, { label: string; group: 'security' | 'tickets' | 'clients' | 'settings'; badge: string }> = {
  pin_setup: { label: 'PIN configuré', group: 'security', badge: 'bg-emerald-100 text-emerald-800' },
  pin_verified: { label: 'Accès PIN validé', group: 'security', badge: 'bg-emerald-100 text-emerald-800' },
  pin_changed: { label: 'PIN modifié', group: 'security', badge: 'bg-blue-100 text-blue-800' },
  pin_failed: { label: 'Mauvais PIN', group: 'security', badge: 'bg-amber-100 text-amber-800' },
  pin_locked: { label: 'ALERTE PIN bloqué', group: 'security', badge: 'bg-red-100 text-red-800' },
  ticket_created: { label: 'Ticket créé', group: 'tickets', badge: 'bg-cream text-ink' },
  ticket_verified: { label: 'Ticket vérifié', group: 'tickets', badge: 'bg-emerald-100 text-emerald-800' },
  ticket_deleted: { label: 'Ticket supprimé', group: 'tickets', badge: 'bg-amber-100 text-amber-800' },
  client_created_from_ticket: { label: 'Ticket → Cliente', group: 'clients', badge: 'bg-blue-100 text-blue-800' },
  client_saved: { label: 'Fiche cliente sauvée', group: 'clients', badge: 'bg-cream text-ink' },
  client_deleted: { label: 'Cliente supprimée', group: 'clients', badge: 'bg-amber-100 text-amber-800' },
  settings_updated: { label: 'Réglages modifiés', group: 'settings', badge: 'bg-cream text-ink' },
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

/**
 * Journal d'audit en lecture seule (partagé Admin & Super Admin).
 * Aucune modification ni suppression possible.
 */
export default function AuditLogPanel() {
  const toast = useToast()
  const [logs, setLogs] = useState<AuditLogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | 'security' | 'tickets' | 'clients' | 'settings'>('all')

  const reload = async () => {
    setLoading(true)
    try {
      setLogs(await fetchAuditLogs(150))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Chargement de l’historique impossible.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const q = query.trim().toLowerCase()
  const filtered = logs.filter((entry) => {
    const meta = ACTION_META[entry.action]
    if (filter !== 'all' && meta?.group !== filter) return false
    if (!q) return true
    return (
      entry.action.toLowerCase().includes(q) ||
      entry.targetLabel.toLowerCase().includes(q) ||
      entry.actorEmail.toLowerCase().includes(q) ||
      (meta?.label.toLowerCase().includes(q) ?? false)
    )
  })

  const alertCount = logs.filter((l) => l.action === 'pin_locked' || l.action === 'pin_failed').length

  return (
    <section className="space-y-4">
      <div className="card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl font-bold flex items-center gap-2">
              <History size={24} className="text-terracotta" />
              Historique (lecture seule)
            </h2>
            <p className="text-sm text-muted mt-1">
              Journal d’audit des actions sensibles et alertes de sécurité (PIN). Non modifiable.
            </p>
          </div>
          <button type="button" className="btn btn-outline !px-3 text-xs shrink-0" disabled={loading} onClick={() => void reload()}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Actualiser
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {([
            { id: 'all', label: `Toutes (${logs.length})` },
            { id: 'security', label: `Sécurité / PIN${alertCount > 0 ? ` (${alertCount})` : ''}` },
            { id: 'tickets', label: 'Tickets' },
            { id: 'clients', label: 'Clientes' },
            { id: 'settings', label: 'Réglages' },
          ] as const).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              className={`chip cursor-pointer transition ${
                filter === pill.id ? 'bg-terracotta text-white chat-bubble-user' : 'bg-cream text-muted hover:text-ink'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrer par action, cible ou email…"
            className="input !pl-11"
          />
        </div>
      </div>

      {loading ? (
        <div className="card p-6 text-sm text-muted">Chargement de l’historique…</div>
      ) : filtered.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted">Aucune entrée enregistrée pour ce filtre.</div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((entry) => {
            const meta = ACTION_META[entry.action] ?? {
              label: entry.action,
              group: 'settings' as const,
              badge: 'bg-cream text-ink',
            }
            const isAlert = entry.action === 'pin_locked' || entry.action === 'pin_failed'
            const Icon =
              isAlert
                ? ShieldAlert
                : meta.group === 'security'
                  ? ShieldCheck
                  : meta.group === 'tickets'
                    ? ClipboardList
                    : meta.group === 'clients'
                      ? UserRound
                      : History

            return (
              <article
                key={entry.id}
                className={`card p-4 flex items-start gap-3 ${isAlert ? 'border-red-300 bg-red-50/60' : ''}`}
              >
                <span className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${isAlert ? 'bg-red-100 text-red-700' : 'bg-cream text-terracotta'}`}>
                  <Icon size={18} />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`chip ${meta.badge}`}>{meta.label}</span>
                    <span className="text-[11px] text-muted">{formatDateTime(entry.createdAt)}</span>
                  </div>
                  {entry.targetLabel && <p className="text-sm font-semibold text-ink">{entry.targetLabel}</p>}
                  <p className="text-xs text-muted truncate">
                    Par : <strong className="text-ink">{entry.actorEmail || 'système'}</strong>
                    {entry.actorRole ? ` (${entry.actorRole === 'super_admin' ? 'Super Admin' : 'Admin'})` : ''}
                  </p>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
