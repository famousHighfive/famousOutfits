import { CalendarCheck, ImagePlus, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { formatLocalDate } from '../lib/format'
import { removeStorageFile, signCreationPhotos, uploadCreationPhoto } from '../lib/images'
import { deleteCreationAdmin, fetchAllCreationsAdmin, saveCreationAdmin, type Creation } from '../lib/store'

function CreationForm({
  creation,
  onDone,
  onCancel,
}: {
  creation?: Creation
  onDone: () => void
  onCancel: () => void
}) {
  const [recordId, setRecordId] = useState<string | undefined>(creation?.id)
  const [title, setTitle] = useState(creation?.title ?? '')
  const [fabric, setFabric] = useState(creation?.fabric ?? '')
  const [description, setDescription] = useState(creation?.description ?? '')
  const [photoPath, setPhotoPath] = useState(creation?.photoPath ?? '')
  const [photoPreview, setPhotoPreview] = useState(creation?.photoUrl ?? '')
  const [clientName, setClientName] = useState(creation?.clientName ?? '')
  const [agreementDate, setAgreementDate] = useState(creation?.agreementDate ?? '')
  const [date, setDate] = useState(creation?.date ?? new Date().toISOString().slice(0, 10))
  const [published, setPublished] = useState(creation?.published ?? false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const uploadPhoto = async (file?: File) => {
    if (!file) return
    if (!agreementDate) {
      setError('Saisissez d’abord la date d’accord du client : la photo ne peut pas être téléversée avant.')
      return
    }
    if (!title.trim() || !fabric.trim()) {
      setError('Renseignez d’abord le titre et le tissu avant de téléverser la photo.')
      return
    }
    setBusy(true)
    setError('')
    try {
      // S'assurer que la réalisation + date_accord existent en base AVANT l'upload (vérifié par RLS Storage).
      let id = recordId
      const saved = await saveCreationAdmin({
        id,
        title: title.trim(),
        fabric: fabric.trim(),
        description: description.trim(),
        photoPath,
        clientName: clientName.trim() || null,
        agreementDate,
        date,
        published: false,
      })
      id = saved.id
      setRecordId(id)

      const newPath = await uploadCreationPhoto(id, file)
      if (photoPath && photoPath !== newPath) {
        await removeStorageFile('realisation-photos', photoPath)
      }
      setPhotoPath(newPath)
      const signed = await signCreationPhotos([newPath])
      setPhotoPreview(signed[newPath] ?? '')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Image non téléversée.')
    } finally {
      setBusy(false)
    }
  }

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (!title.trim() || !fabric.trim()) { setError('Le titre et le tissu sont nécessaires.'); return }
    if (published && !agreementDate) { setError('La date d’accord client est obligatoire avant de publier.'); return }
    if (published && !photoPath) { setError('Ajoutez une photo avant de publier.'); return }
    setBusy(true)
    setError('')
    try {
      await saveCreationAdmin({
        id: recordId,
        title: title.trim(),
        fabric: fabric.trim(),
        description: description.trim(),
        photoPath,
        clientName: clientName.trim() || null,
        agreementDate: agreementDate || null,
        date,
        published,
      })
      onDone()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Enregistrement impossible.')
    } finally { setBusy(false) }
  }

  return (
    <form onSubmit={(e) => void save(e)} className="card p-5 space-y-4 animate-fade-up">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-3xl font-bold">{creation ? 'Modifier la réalisation' : 'Nouvelle réalisation client'}</h3>
          <p className="text-sm text-muted mt-1">La date d’accord client est vérifiée en base avant tout envoi de photo.</p>
        </div>
        <button type="button" className="btn btn-outline text-sm" onClick={onCancel}><X size={15} />Annuler</button>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm font-semibold">Titre du modèle<input className="input mt-1" value={title} onChange={(e) => setTitle(e.target.value)} required /></label>
        <label className="text-sm font-semibold">Tissu<input className="input mt-1" value={fabric} onChange={(e) => setFabric(e.target.value)} required /></label>
      </div>

      <label className="block text-sm font-semibold">Description<textarea className="input mt-1 min-h-24" value={description} onChange={(e) => setDescription(e.target.value)} /></label>

      <div className="grid sm:grid-cols-3 gap-3">
        <label className="text-sm font-semibold">Prénom affiché (si accord)<input className="input mt-1" value={clientName} onChange={(e) => setClientName(e.target.value)} /></label>
        <label className="text-sm font-semibold">Date de création<input className="input mt-1" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="text-sm font-semibold">Date d’accord client<input className="input mt-1" type="date" value={agreementDate} onChange={(e) => setAgreementDate(e.target.value)} /></label>
      </div>

      <div className="bg-cream rounded-2xl p-4 space-y-3">
        <h4 className="font-semibold flex items-center gap-2"><ImagePlus size={17} className="text-terracotta" />Photo (bucket privé)</h4>
        {!agreementDate && (
          <p className="text-xs text-terracotta flex items-center gap-2">
            <CalendarCheck size={15} />
            Renseignez la date d’accord client pour débloquer le téléversement.
          </p>
        )}
        <div className="flex items-center gap-3">
          {photoPreview ? (
            <img src={photoPreview} alt="Aperçu" className="w-20 h-20 rounded-xl object-cover" />
          ) : (
            <span className="w-20 h-20 rounded-xl bg-surface grid place-items-center text-muted"><ImagePlus size={24} /></span>
          )}
          <label className={`btn btn-outline text-sm ${!agreementDate || busy ? 'opacity-50 pointer-events-none' : 'cursor-pointer'}`}>
            {busy ? 'Traitement…' : 'Téléverser la photo'}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              disabled={!agreementDate || busy}
              onChange={(e) => { void uploadPhoto(e.target.files?.[0]); e.target.value = '' }}
            />
          </label>
        </div>
      </div>

      <label className="flex items-center gap-3 min-h-11 text-sm font-semibold cursor-pointer">
        <input type="checkbox" className="w-5 h-5 accent-terracotta" checked={published} onChange={(e) => setPublished(e.target.checked)} />
        Publier dans les réalisations
      </label>

      {error && <p className="text-sm text-terracotta" role="alert">{error}</p>}
      <button className="btn btn-primary w-full" type="submit" disabled={busy}>
        {busy ? 'Enregistrement…' : 'Enregistrer la réalisation'}
      </button>
    </form>
  )
}

export default function CreationsAdmin() {
  const [creations, setCreations] = useState<Creation[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [error, setError] = useState('')

  const reload = async () => {
    setError('')
    try {
      setCreations(await fetchAllCreationsAdmin())
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chargement impossible.')
    } finally { setLoading(false) }
  }

  useEffect(() => { void reload() }, [])

  if (loading) return <div className="card p-6 text-sm text-muted">Chargement des réalisations…</div>

  if (editing) {
    const creation = editing === 'new' ? undefined : creations.find((item) => item.id === editing)
    return (
      <CreationForm
        key={editing}
        creation={creation}
        onDone={() => { setEditing(null); void reload() }}
        onCancel={() => setEditing(null)}
      />
    )
  }

  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold">Réalisations clients</h2>
          <p className="text-sm text-muted mt-1">Stockées dans un bucket privé, publiées uniquement avec accord.</p>
        </div>
        <button type="button" className="btn btn-primary !px-3.5 text-sm shrink-0" onClick={() => setEditing('new')}>
          <Plus size={16} />Nouvelle
        </button>
      </div>

      {error && <p className="card p-3 text-sm text-terracotta" role="alert">{error}</p>}

      {creations.length === 0 ? (
        <div className="card p-6 text-center text-muted">Aucune réalisation pour le moment.</div>
      ) : (
        <div className="grid gap-3">
          {creations.map((creation) => (
            <article key={creation.id} className="card p-4 space-y-3">
              <div className="flex gap-3">
                {creation.photoUrl ? (
                  <img src={creation.photoUrl} alt="" className="w-20 h-20 rounded-xl object-cover bg-cream shrink-0" />
                ) : (
                  <span className="w-20 h-20 rounded-xl bg-cream grid place-items-center text-muted shrink-0"><ImagePlus size={22} /></span>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{creation.title}</h3>
                    <span className={`chip ${creation.published && creation.agreementDate ? 'bg-green-100 text-green-800' : 'bg-cream text-muted'}`}>
                      {creation.published && creation.agreementDate ? 'Publiée' : 'Masquée'}
                    </span>
                  </div>
                  <p className="text-xs text-muted mt-1">{creation.fabric} · {creation.clientName || 'Prénom non affiché'}</p>
                  <p className="text-xs text-muted mt-1">
                    {creation.agreementDate ? `Accord : ${formatLocalDate(creation.agreementDate)}` : 'Accord client manquant'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-outline !px-3 text-xs" onClick={() => setEditing(creation.id)}>
                  <Pencil size={14} />Modifier
                </button>
                <button
                  type="button"
                  className="btn btn-outline !px-3 text-xs"
                  onClick={() => {
                    if (!creation.published && (!creation.agreementDate || !creation.photoPath)) {
                      setError('Date d’accord et photo sont obligatoires avant publication.')
                      return
                    }
                    void saveCreationAdmin({ ...creation, published: !creation.published })
                      .then(reload)
                      .catch((c) => setError(c instanceof Error ? c.message : 'Erreur'))
                  }}
                >
                  {creation.published ? 'Masquer' : 'Publier'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline !px-3 text-xs text-terracotta"
                  onClick={() => {
                    if (!window.confirm(`Supprimer « ${creation.title} » et sa photo ?`)) return
                    void deleteCreationAdmin(creation).then(reload).catch((c) => setError(c instanceof Error ? c.message : 'Erreur'))
                  }}
                >
                  <Trash2 size={14} />Supprimer
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
