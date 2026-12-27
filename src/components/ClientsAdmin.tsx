import { Check, Download, LayoutGrid, List, Pencil, Plus, Ruler, Save, Search, Trash2, UserRound, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { MEASURE_GROUPS } from '../config/measures'
import { downloadFormatImage } from '../lib/pdf'
import {
  deleteClientAdmin,
  fetchClientsAdmin,
  recordAudit,
  saveClientAdmin,
  type ClientMeasureEntry,
  type ClientRecord,
} from '../lib/store'
import AdminHelpGuide from './AdminHelpGuide'
import BulkActionBar from './BulkActionBar'
import ConfirmModal from './ConfirmModal'
import { useToast } from './ToastProvider'

const HELP_STEPS = [
  { title: 'Ajouter une cliente', text: 'Cliquez sur « Nouvelle fiche » pour enregistrer le nom, le contact et les notes de votre cliente.', target: '[data-tour="client-add"]' },
  { title: 'Saisir les mesures', text: 'Ajoutez chaque libellé (ex. Tour poitrine, LB) et renseignez la valeur en cm juste à côté.' },
  { title: 'Retrouver en 1 seconde', text: 'Utilisez la barre de recherche ou exportez la fiche en image PNG si besoin.', target: '[data-tour="client-search"]' },
]

function presetMeasuresForSex(sexe: string): ClientMeasureEntry[] {
  const groups =
    sexe === 'Homme'
      ? MEASURE_GROUPS.filter((g) => g.id.startsWith('homme-'))
      : sexe === 'Femme'
        ? MEASURE_GROUPS.filter((g) => g.id.startsWith('femme-'))
        : MEASURE_GROUPS
  return groups.flatMap((g) =>
    g.items.map((m) => ({
      id: m.id,
      label: m.label,
      value: '',
    })),
  )
}

function ClientForm({
  client,
  onDone,
  onCancel,
}: {
  client?: ClientRecord
  onDone: () => void
  onCancel: () => void
}) {
  const toast = useToast()
  const initialSex = client?.sexe ?? 'Femme'
  const [name, setName] = useState(client?.name ?? '')
  const [contact, setContact] = useState(client?.contact ?? '')
  const [sexe, setSexe] = useState(initialSex)
  const [notes, setNotes] = useState(client?.notes ?? '')
  const [measurements, setMeasurements] = useState<ClientMeasureEntry[]>(() =>
    client
      ? client.measurements.map((m) => ({ ...m }))
      : presetMeasuresForSex(initialSex),
  )
  const [editingLabelId, setEditingLabelId] = useState<string | null>(null)
  const [editingLabelText, setEditingLabelText] = useState('')
  const [newLabel, setNewLabel] = useState('')
  const [newValue, setNewValue] = useState('')
  const [pendingMeasureId, setPendingMeasureId] = useState<string | null>(null)
  const [confirmPresetSex, setConfirmPresetSex] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const handleSexChange = (nextSexe: string) => {
    setSexe(nextSexe)
    const hasValues = measurements.some((m) => m.value.trim().length > 0)
    if (!hasValues) {
      setMeasurements(presetMeasuresForSex(nextSexe))
    }
  }

  const applyPreset = (targetSexe: string) => {
    setMeasurements(presetMeasuresForSex(targetSexe))
    setConfirmPresetSex(null)
    toast.info(`Mesures préremplies (${targetSexe}).`)
  }

  const startEditLabel = (entry: ClientMeasureEntry) => {
    setEditingLabelId(entry.id)
    setEditingLabelText(entry.label)
  }

  const saveEditLabel = (id: string) => {
    const trimmed = editingLabelText.trim()
    if (trimmed) {
      updateMeasure(id, 'label', trimmed)
    }
    setEditingLabelId(null)
  }

  const addMeasure = () => {
    const label = newLabel.trim()
    if (!label) return
    setMeasurements((curr) => [
      ...curr,
      { id: crypto.randomUUID(), label, value: newValue.trim() },
    ])
    setNewLabel('')
    setNewValue('')
  }

  const updateMeasure = (id: string, field: 'label' | 'value', val: string) => {
    setMeasurements((curr) =>
      curr.map((item) => (item.id === id ? { ...item, [field]: val } : item)),
    )
  }

  const handleSave = async (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      toast.error('Le nom du client est obligatoire.')
      return
    }
    setBusy(true)
    try {
      await saveClientAdmin({
        id: client?.id,
        name: name.trim(),
        contact: contact.trim(),
        sexe,
        notes: notes.trim(),
        measurements: measurements.filter((m) => m.label.trim().length > 0),
      })
      toast.success(client ? 'Fiche cliente mise à jour.' : 'Cliente enregistrée.')
      recordAudit('client_saved', 'client', name.trim(), { updated: Boolean(client) })
      onDone()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Enregistrement impossible.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={(e) => void handleSave(e)} className="card p-5 sm:p-6 space-y-5 animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-3xl font-bold">
            {client ? `Fiche de ${client.name}` : 'Nouvelle fiche cliente'}
          </h3>
          <p className="text-xs text-muted mt-1">Gardez ses coordonnées et ses mesures au même endroit.</p>
        </div>
        <button type="button" className="btn btn-outline text-sm shrink-0" onClick={onCancel}>
          <X size={15} />Fermer
        </button>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <label className="text-sm font-semibold">
          Nom & prénom
          <input className="input mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Aïcha Dossou" required />
        </label>
        <label className="text-sm font-semibold">
          Téléphone / WhatsApp
          <input className="input mt-1" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Ex. 22901XXXXXXXX" />
        </label>
        <label className="text-sm font-semibold">
          Sexe
          <select className="input mt-1" value={sexe} onChange={(e) => handleSexChange(e.target.value)}>
            <option>Femme</option>
            <option>Homme</option>
            <option>Non précisé</option>
          </select>
        </label>
      </div>

      {/* Bloc mesures : lignes préremplies selon le sexe + libellé éditable et valeur côte à côte */}
      <div className="bg-cream rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-semibold flex items-center gap-2 text-sm">
            <Ruler size={17} className="text-terracotta" />
            Mesures enregistrées ({measurements.length})
          </h4>
          <button
            type="button"
            onClick={() => {
              const hasValues = measurements.some((m) => m.value.trim().length > 0)
              if (hasValues) setConfirmPresetSex(sexe)
              else applyPreset(sexe)
            }}
            className="btn btn-outline !min-h-8 !px-3 text-xs"
          >
            Préremplir ({sexe})
          </button>
        </div>

        {/* Ligne d'ajout rapide */}
        <div className="grid sm:grid-cols-[1fr_140px_auto] gap-2">
          <input
            className="input !min-h-11 text-sm"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Libellé (ex. Tour poitrine, LB)"
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addMeasure() } }}
          />
          <input
            className="input !min-h-11 text-sm"
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            placeholder="Mesure (cm)"
            inputMode="decimal"
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addMeasure() } }}
          />
          <button type="button" className="btn btn-outline !min-h-11 text-xs shrink-0" onClick={addMeasure}>
            <Plus size={15} />Ajouter
          </button>
        </div>

        {/* Liste des mesures préremplies / ajoutées avec édition et suppression */}
        {measurements.length === 0 ? (
          <p className="text-xs text-muted text-center py-3">Aucune mesure ajoutée pour le moment. Utilisez « Préremplir » ou la ligne ci-dessus.</p>
        ) : (
          <div className="space-y-2 pt-1">
            {measurements.map((entry) => {
              const isEditingLabel = editingLabelId === entry.id
              return (
                <div key={entry.id} className="grid grid-cols-[1fr_92px_auto] sm:grid-cols-[1fr_130px_auto] gap-2 items-center bg-surface/70 rounded-xl px-2.5 py-1.5 border border-line/60">
                  {isEditingLabel ? (
                    <div className="flex items-center gap-1 min-w-0">
                      <input
                        className="input !min-h-9 !py-1 !px-2 text-xs flex-1 min-w-0"
                        value={editingLabelText}
                        onChange={(e) => setEditingLabelText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') { e.preventDefault(); saveEditLabel(entry.id) }
                          if (e.key === 'Escape') setEditingLabelId(null)
                        }}
                        aria-label="Modifier le libellé"
                      />
                      <button
                        type="button"
                        aria-label="Valider"
                        onClick={() => saveEditLabel(entry.id)}
                        className="w-8 h-8 rounded-lg grid place-items-center text-emerald-700 hover:bg-cream cursor-pointer shrink-0"
                      >
                        <Check size={14} />
                      </button>
                    </div>
                  ) : (
                    <span className="text-sm font-medium text-ink truncate pl-1" title={entry.label}>
                      {entry.label}
                    </span>
                  )}
                  <input
                    className="input !min-h-9 !py-1 !px-2.5 text-sm"
                    value={entry.value}
                    onChange={(e) => updateMeasure(entry.id, 'value', e.target.value)}
                    placeholder="cm"
                    inputMode="decimal"
                    aria-label={`Valeur pour ${entry.label}`}
                  />
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => (isEditingLabel ? setEditingLabelId(null) : startEditLabel(entry))}
                      aria-label={`Modifier ${entry.label}`}
                      className="w-9 h-9 rounded-xl bg-surface border border-line text-muted hover:text-terracotta grid place-items-center cursor-pointer"
                    >
                      {isEditingLabel ? <X size={14} /> : <Pencil size={14} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingMeasureId(entry.id)}
                      aria-label={`Supprimer ${entry.label}`}
                      className="w-9 h-9 rounded-xl bg-surface border border-line text-muted hover:text-red-600 grid place-items-center cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <label className="block text-sm font-semibold">
        Notes / préférences (optionnel)
        <textarea
          className="input mt-1 min-h-20 text-sm"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Ex. Préfère les coupes amples, aime le wax bleu…"
        />
      </label>

      <button type="submit" disabled={busy} className="btn btn-primary w-full">
        <Save size={17} />
        {busy ? 'Enregistrement…' : 'Enregistrer la fiche'}
      </button>

      {confirmPresetSex && (
        <ConfirmModal
          title="Remplacer les mesures ?"
          message={`Certaines mesures contiennent déjà des valeurs. Voulez-vous les remplacer par les lignes préremplies (${confirmPresetSex}) ?`}
          confirmLabel="Remplacer"
          onCancel={() => setConfirmPresetSex(null)}
          onConfirm={() => applyPreset(confirmPresetSex)}
        />
      )}

      {pendingMeasureId && (
        <ConfirmModal
          title="Retirer cette mesure ?"
          message="Cette ligne de mesure sera retirée de la fiche."
          confirmLabel="Retirer"
          onCancel={() => setPendingMeasureId(null)}
          onConfirm={() => {
            setMeasurements((curr) => curr.filter((m) => m.id !== pendingMeasureId))
            setPendingMeasureId(null)
            toast.info('Mesure retirée. Pensez à enregistrer la fiche.')
          }}
        />
      )}
    </form>
  )
}

export default function ClientsAdmin() {
  const toast = useToast()
  const [clients, setClients] = useState<ClientRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [pendingDelete, setPendingDelete] = useState<ClientRecord | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkBusy, setBulkBusy] = useState(false)
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false)

  const reload = async () => {
    try {
      setClients(await fetchClientsAdmin())
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Chargement impossible.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (loading) return <div className="card p-6 text-sm text-muted">Chargement de vos clientes…</div>

  if (editing) {
    const client = editing === 'new' ? undefined : clients.find((c) => c.id === editing)
    return (
      <ClientForm
        key={editing}
        client={client}
        onDone={() => { setEditing(null); void reload() }}
        onCancel={() => setEditing(null)}
      />
    )
  }

  const q = query.trim().toLowerCase()
  const filtered = q
    ? clients.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.contact.toLowerCase().includes(q) ||
          c.notes.toLowerCase().includes(q),
      )
    : clients

  const exportClientPng = (client: ClientRecord) => {
    const fields = client.measurements.map((m) => ({
      id: m.id,
      label: m.label,
      hint: '',
      zone: 'haut' as const,
    }))
    const values = Object.fromEntries(client.measurements.map((m) => [m.id, m.value]))
    downloadFormatImage(client.name, `${client.sexe} · ${client.contact || 'Carnet FamousOutfits'}`, fields, values)
    toast.success('Fiche téléchargée en image.')
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAllFiltered = () => {
    const visibleIds = filtered.map((c) => c.id)
    const allIn = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id))
    setSelectedIds(allIn ? new Set() : new Set(visibleIds))
  }

  const runBulkDelete = async () => {
    const targets = clients.filter((c) => selectedIds.has(c.id))
    setBulkBusy(true)
    try {
      await Promise.all(targets.map((c) => deleteClientAdmin(c.id)))
      recordAudit('client_deleted', 'client', `${targets.length} fiches supprimées`)
      toast.success(`${targets.length} fiche(s) cliente(s) supprimée(s).`)
      setSelectedIds(new Set())
      setConfirmBulkDelete(false)
      await reload()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Suppression impossible.')
    } finally { setBulkBusy(false) }
  }

  return (
    <section className="space-y-5">
      <AdminHelpGuide
        storageKey="clients"
        heading="Comment utiliser votre carnet de clientes ?"
        steps={HELP_STEPS}
      />

      <div className="card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl font-bold">Mes clientes</h2>
            <p className="text-sm text-muted mt-1">Enregistrez vos clientes et leurs mesures pour les retrouver à tout moment.</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex border border-line bg-surface rounded-full p-0.5" role="group" aria-label="Mode d'affichage">
              <button type="button" onClick={() => setView('grid')} aria-label="Vue grille" className={`w-9 h-9 rounded-full grid place-items-center cursor-pointer ${view === 'grid' ? 'bg-terracotta text-white chat-bubble-user' : 'text-muted'}`}>
                <LayoutGrid size={16} />
              </button>
              <button type="button" onClick={() => setView('list')} aria-label="Vue liste" className={`w-9 h-9 rounded-full grid place-items-center cursor-pointer ${view === 'list' ? 'bg-terracotta text-white chat-bubble-user' : 'text-muted'}`}>
                <List size={16} />
              </button>
            </div>
            <button data-tour="client-add" type="button" className="btn btn-primary !px-3.5 text-sm shrink-0" onClick={() => setEditing('new')}>
              <Plus size={16} />Nouvelle fiche
            </button>
          </div>
        </div>

        <div data-tour="client-search" className="relative">
          <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher par nom ou téléphone…"
            className="input !pl-11"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-8 text-center space-y-2 border-dashed">
          <UserRound size={30} className="mx-auto text-terracotta" strokeWidth={1.5} />
          <p className="font-semibold text-sm">{q ? 'Aucune cliente trouvée.' : 'Aucune cliente enregistrée pour le moment.'}</p>
          {!q && (
            <button type="button" className="btn btn-outline inline-flex text-xs mt-1" onClick={() => setEditing('new')}>
              <Plus size={14} />Créer ma première fiche cliente
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <BulkActionBar
            totalCount={filtered.length}
            selectedCount={selectedIds.size}
            onToggleAll={toggleAllFiltered}
            onClear={() => setSelectedIds(new Set())}
          >
            <button type="button" disabled={bulkBusy} className="btn btn-outline !min-h-8 !px-3 text-xs text-terracotta" onClick={() => setConfirmBulkDelete(true)}>
              <Trash2 size={13} />Supprimer
            </button>
          </BulkActionBar>
          <div className={view === 'grid' ? 'grid sm:grid-cols-2 gap-3.5' : 'grid gap-2.5'}>
          {filtered.map((client) => {
            const isSelected = selectedIds.has(client.id)
            return (
            <article key={client.id} className={`${view === 'list' ? 'card p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3' : 'card p-4 space-y-3'} ${isSelected ? 'border-terracotta ring-1 ring-terracotta/30' : ''}`}>
              <div className="flex items-start gap-3 min-w-0">
                <label className="pt-2.5 shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-terracotta"
                    checked={isSelected}
                    onChange={() => toggleSelect(client.id)}
                    aria-label={`Sélectionner ${client.name}`}
                  />
                </label>
                <span className="w-11 h-11 rounded-2xl bg-cream text-terracotta grid place-items-center shrink-0">
                  <UserRound size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-2xl font-bold leading-tight truncate">{client.name}</h3>
                  <p className="text-xs text-muted mt-0.5">
                    {client.sexe}{client.contact ? ` · ${client.contact}` : ''}
                  </p>
                  <p className="text-xs font-semibold text-terracotta mt-1">
                    {client.measurements.length} mesure{client.measurements.length > 1 ? 's' : ''} enregistrée{client.measurements.length > 1 ? 's' : ''}
                  </p>
                </div>
              </div>

              {view === 'grid' && client.measurements.length > 0 && (
                <div className="bg-cream rounded-xl p-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  {client.measurements.slice(0, 4).map((m) => (
                    <span key={m.id} className="text-muted">
                      {m.label} : <strong className="text-ink">{m.value || '—'}</strong>
                    </span>
                  ))}
                  {client.measurements.length > 4 && <span className="text-muted">…</span>}
                </div>
              )}

              <div className={view === 'list' ? 'flex items-center gap-2 shrink-0' : 'flex flex-wrap gap-2 pt-1 border-t border-line/70'}>
                <button type="button" className={`btn btn-outline !px-3 !min-h-10 text-xs ${view === 'grid' ? 'flex-1' : ''}`} onClick={() => setEditing(client.id)}>
                  <Pencil size={13} />{view === 'list' ? 'Modifier' : 'Ouvrir / Modifier'}
                </button>
                {client.measurements.length > 0 && (
                  <button type="button" className="btn btn-outline !px-3 !min-h-10 text-xs" onClick={() => exportClientPng(client)} title="Télécharger en image">
                    <Download size={13} />Image
                  </button>
                )}
                <button
                  type="button"
                  aria-label={`Supprimer ${client.name}`}
                  className="btn btn-outline !px-3 !min-h-10 text-xs text-terracotta"
                  onClick={() => setPendingDelete(client)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </article>
            )
          })}
          </div>
        </div>
      )}

      {confirmBulkDelete && (
        <ConfirmModal
          title={`Supprimer ${selectedIds.size} fiche(s) cliente(s) ?`}
          message="Toutes les fiches sélectionnées et leurs mesures seront définitivement supprimées."
          confirmLabel="Supprimer tout"
          busy={bulkBusy}
          onCancel={() => setConfirmBulkDelete(false)}
          onConfirm={() => void runBulkDelete()}
        />
      )}

      {pendingDelete && (
        <ConfirmModal
          title="Supprimer cette fiche cliente ?"
          message={`La fiche de « ${pendingDelete.name} » et toutes ses mesures seront supprimées.`}
          confirmLabel="Supprimer"
          busy={deleting}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            setDeleting(true)
            void deleteClientAdmin(pendingDelete.id)
              .then(() => {
                recordAudit('client_deleted', 'client', pendingDelete.name)
                toast.success(`Fiche de « ${pendingDelete.name} » supprimée.`)
                setPendingDelete(null)
                return reload()
              })
              .catch((c) => toast.error(c instanceof Error ? c.message : 'Suppression impossible.'))
              .finally(() => setDeleting(false))
          }}
        />
      )}
    </section>
  )
}
