import { BarChart3, Check, ClipboardList, ExternalLink, History, KeyRound, LockKeyhole, LogOut, Play, Ruler, Search, Settings, Shirt, Sparkles, Tag, Users } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import AdminHelpGuide from '../components/AdminHelpGuide'
import AgossiAvatar from '../components/AgossiAvatar'
import AuditLogPanel from '../components/AuditLogPanel'
import CategoriesAdmin from '../components/CategoriesAdmin'
import ClientsAdmin from '../components/ClientsAdmin'
import CreationsAdmin from '../components/CreationsAdmin'
import MeasurementFormatsAdmin from '../components/MeasurementFormatsAdmin'
import OutfitAdmin from '../components/OutfitAdmin'
import PinGate, { ChangePinModal, clearPinSession } from '../components/PinGate'
import ReferencesAdmin from '../components/ReferencesAdmin'
import { useSettings } from '../components/SettingsContext'
import SupabaseNotice from '../components/SupabaseNotice'
import { ThemeToggleCompact } from '../components/ThemeToggle'
import TicketsAdmin from '../components/TicketsAdmin'
import { useToast } from '../components/ToastProvider'
import VideosAdmin from '../components/VideosAdmin'
import { usePageMeta } from '../lib/meta'
import {
  fetchSettings,
  fetchTicketsAdmin,
  getAdminRole,
  saveSettingsAdmin,
  signInAdmin,
  signOutAdmin,
  type AdminRole,
  type Settings as SettingsData,
} from '../lib/store'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { safeExternalUrl } from '../theme'

type AdminTab = 'categories' | 'clients' | 'tickets' | 'formats' | 'collection' | 'realisations' | 'videos' | 'references' | 'historique' | 'reglages'

const TABS = [
  { id: 'categories', label: 'Catégories', icon: Tag },
  { id: 'clients', label: 'Clientes', icon: Users },
  { id: 'tickets', label: 'Tickets', icon: ClipboardList },
  { id: 'formats', label: 'Mes formats', icon: Ruler },
  { id: 'collection', label: 'Collection', icon: Shirt },
  { id: 'realisations', label: 'Réalisations', icon: Sparkles },
  { id: 'videos', label: 'Vidéos', icon: Play },
  { id: 'references', label: 'Références', icon: Search },
  { id: 'historique', label: 'Historique', icon: History },
  { id: 'reglages', label: 'Réglages', icon: Settings },
] as const

const SETTINGS_HELP = [
  { title: 'Contacts & réseaux', text: 'Renseignez vos numéros et liens pour qu’ils apparaissent dans le modal Prendre rendez-vous.', target: '[data-tour="settings-contacts"]' },
  { title: 'Page À propos', text: 'Le bloc en haut vous montre ce qui est déjà affiché sur le site. Modifiez en dessous et enregistrez.', target: '[data-tour="settings-about"]' },
  { title: 'Guider Agossi', text: 'Précisez les infos utiles et les interdictions : votre assistante en tiendra compte immédiatement.', target: '[data-tour="settings-agossi"]' },
]

function Login({ onLogin }: { onLogin: (role: AdminRole) => void }) {
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(''); setBusy(true)
    try {
      const role = await signInAdmin(email, password)
      toast.success('Connexion réussie.')
      onLogin(role)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Connexion impossible.')
    } finally { setBusy(false) }
  }

  return (
    <div className="min-h-screen bg-ivory flex items-center justify-center p-4">
      <div className="card p-6 sm:p-7 w-full max-w-md animate-fade-up">
        <div className="flex items-center justify-between">
          <Link to="/" className="text-terracotta text-sm font-semibold min-h-11 inline-flex items-center">← Retour au site</Link>
          <ThemeToggleCompact />
        </div>
        <span className="w-14 h-14 rounded-full bg-cream text-terracotta grid place-items-center mt-4">
          <LockKeyhole size={25} />
        </span>
        <h1 className="font-display text-4xl font-bold mt-4">Accès privé</h1>
        <p className="text-sm text-muted mt-2 leading-relaxed">
          Connectez-vous avec vos identifiants pour accéder à votre espace de gestion.
        </p>
        <form onSubmit={(e) => void submit(e)} className="space-y-3 mt-5">
          <label className="block text-sm font-semibold">
            Adresse email
            <input
              className="input mt-1"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="votre@email.com"
            />
          </label>
          <label className="block text-sm font-semibold">
            Mot de passe
            <input
              className="input mt-1"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Votre mot de passe"
            />
          </label>
          {error && <p className="text-sm text-terracotta" role="alert">{error}</p>}
          <button className="btn btn-primary w-full" type="submit" disabled={busy}>
            {busy ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>
      </div>
    </div>
  )
}

function SettingsAdmin() {
  const { reload } = useSettings()
  const toast = useToast()
  const [form, setForm] = useState<SettingsData | null>(null)
  const [savedSnapshot, setSavedSnapshot] = useState<SettingsData | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchSettings(true)
      .then((data) => {
        setForm(data)
        setSavedSnapshot(data)
      })
      .catch((cause) => setError(cause instanceof Error ? cause.message : 'Chargement impossible.'))
  }, [])

  if (!form) {
    return (
      <div className="card p-6 text-sm text-muted">
        {error ? <p className="text-terracotta" role="alert">{error}</p> : 'Chargement des réglages…'}
      </div>
    )
  }

  const save = async (event: FormEvent) => {
    event.preventDefault(); setError('')
    for (const key of ['facebook', 'instagram', 'tiktok', 'youtube'] as const) {
      if (form[key].trim() && !safeExternalUrl(form[key])) {
        toast.error(`Le lien ${key} doit commencer par https:// ou http://.`)
        return
      }
    }
    setSaving(true)
    try {
      await saveSettingsAdmin(form)
      setSavedSnapshot(form)
      await reload()
      setSaved(true)
      toast.success('Tous vos réglages ont été enregistrés.')
      setTimeout(() => setSaved(false), 1800)
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Enregistrement impossible.')
    } finally { setSaving(false) }
  }

  return (
    <form onSubmit={(e) => void save(e)} className="space-y-5 animate-fade-up">
      <AdminHelpGuide
        storageKey="reglages"
        heading="Comment personnaliser votre site et Agossi ?"
        steps={SETTINGS_HELP}
      />

      <section data-tour="settings-contacts" className="card p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-3xl font-bold">Contacts & réseaux</h2>
          <p className="text-xs text-muted mt-1">Affichés dans le modal « Prendre rendez-vous » et sur votre page À propos.</p>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <label className="text-sm font-semibold">
            Téléphone
            <input className="input mt-1" value={form.phone} placeholder="+229 01 XX XX XX XX" onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </label>
          <label className="text-sm font-semibold">
            WhatsApp (sans + ni espaces)
            <input className="input mt-1" value={form.whatsapp} placeholder="22901XXXXXXXX" onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
          </label>
          <label className="text-sm font-semibold">
            Email
            <input className="input mt-1" type="email" value={form.email} placeholder="contact@votre-atelier.com" onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <label className="text-sm font-semibold">Facebook<input className="input mt-1" type="url" value={form.facebook} placeholder="https://facebook.com/..." onChange={(e) => setForm({ ...form, facebook: e.target.value })} /></label>
          <label className="text-sm font-semibold">Instagram<input className="input mt-1" type="url" value={form.instagram} placeholder="https://instagram.com/..." onChange={(e) => setForm({ ...form, instagram: e.target.value })} /></label>
          <label className="text-sm font-semibold">TikTok<input className="input mt-1" type="url" value={form.tiktok} placeholder="https://tiktok.com/@..." onChange={(e) => setForm({ ...form, tiktok: e.target.value })} /></label>
          <label className="text-sm font-semibold">YouTube<input className="input mt-1" type="url" value={form.youtube} placeholder="https://youtube.com/@..." onChange={(e) => setForm({ ...form, youtube: e.target.value })} /></label>
        </div>
      </section>

      <section data-tour="settings-about" className="card p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-3xl font-bold">Page « À propos »</h2>
          <p className="text-xs text-muted mt-1">Ces textes apparaissent sous votre grande photo.</p>
        </div>

        {savedSnapshot && (savedSnapshot.about.trim() || savedSnapshot.proJourney.trim() || savedSnapshot.socialJourney.trim()) ? (
          <div className="bg-cream rounded-2xl p-4 space-y-3 border border-line">
            <p className="text-[11px] font-bold uppercase tracking-wider text-terracotta">Déjà enregistré et visible sur le site</p>
            {savedSnapshot.about.trim() && (
              <div>
                <p className="text-xs font-bold text-ink">Présentation</p>
                <p className="text-xs text-muted whitespace-pre-wrap mt-0.5">{savedSnapshot.about}</p>
              </div>
            )}
            {savedSnapshot.proJourney.trim() && (
              <div>
                <p className="text-xs font-bold text-ink">Parcours professionnel</p>
                <p className="text-xs text-muted whitespace-pre-wrap mt-0.5">{savedSnapshot.proJourney}</p>
              </div>
            )}
            {savedSnapshot.socialJourney.trim() && (
              <div>
                <p className="text-xs font-bold text-ink">Expériences sociales</p>
                <p className="text-xs text-muted whitespace-pre-wrap mt-0.5">{savedSnapshot.socialJourney}</p>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-muted bg-cream rounded-2xl p-3">Aucun texte « À propos » enregistré pour le moment.</p>
        )}

        <label className="block text-sm font-semibold">
          Modifier la présentation générale
          <textarea className="input mt-1 min-h-24" value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} placeholder="Parlez de votre passion pour la mode et votre façon d’accompagner vos clientes…" />
        </label>

        <div className="grid sm:grid-cols-2 gap-3">
          <label className="text-sm font-semibold">
            Modifier le parcours professionnel
            <textarea className="input mt-1 min-h-28 text-sm" value={form.proJourney} onChange={(e) => setForm({ ...form, proJourney: e.target.value })} placeholder="Votre formation en stylisme modélisme, vos ateliers, vos spécialités…" />
          </label>
          <label className="text-sm font-semibold">
            Modifier les expériences sociales (une par ligne)
            <textarea className="input mt-1 min-h-28 text-sm" value={form.socialJourney} onChange={(e) => setForm({ ...form, socialJourney: e.target.value })} placeholder="Une expérience par ligne…" />
          </label>
        </div>
      </section>

      <section data-tour="settings-agossi" className="card p-5 sm:p-6 space-y-4 bg-cream border-0">
        <div className="flex items-center gap-3">
          <AgossiAvatar size={46} />
          <div>
            <h2 className="font-display text-3xl font-bold leading-none">Agossi (IA)</h2>
            <p className="text-xs text-muted mt-1">Guidez ce que votre assistante doit dire ou ne jamais faire.</p>
          </div>
        </div>

        <label className="flex items-center gap-3 min-h-11 text-sm font-semibold cursor-pointer">
          <input type="checkbox" className="w-5 h-5 accent-terracotta" checked={form.assistantEnabled} onChange={(e) => setForm({ ...form, assistantEnabled: e.target.checked })} />
          Activer le bouton de chat Agossi sur le site
        </label>

        <label className="block text-sm font-semibold">
          Message d’accueil d’Agossi
          <textarea className="input mt-1 min-h-20 text-sm" value={form.assistantWelcome} onChange={(e) => setForm({ ...form, assistantWelcome: e.target.value })} placeholder="Bonjour ! Je suis Agossi..." />
        </label>

        <div className="grid sm:grid-cols-2 gap-3">
          <label className="text-sm font-semibold">
            Infos complémentaires à connaître
            <textarea className="input mt-1 min-h-28 text-sm" value={form.assistantExtraInfo} onChange={(e) => setForm({ ...form, assistantExtraInfo: e.target.value })} placeholder="Ex. Atelier ouvert du lundi au samedi à Cotonou. Délai moyen selon le modèle…" />
          </label>
          <label className="text-sm font-semibold">
            Interdictions / règles strictes
            <textarea className="input mt-1 min-h-28 text-sm" value={form.assistantRestrictions} onChange={(e) => setForm({ ...form, assistantRestrictions: e.target.value })} placeholder="Ex. Ne jamais donner de réduction. Ne jamais promettre une livraison express…" />
          </label>
        </div>
      </section>

      <button className="btn btn-primary w-full" type="submit" disabled={saving}>
        {saved ? <><Check size={17} />Tout est enregistré !</> : saving ? 'Enregistrement…' : 'Enregistrer tous les réglages'}
      </button>

      <PinSecurityCard />
    </form>
  )
}

function PinSecurityCard() {
  const [open, setOpen] = useState(false)
  return (
    <section className="card p-5 sm:p-6 space-y-3 border border-terracotta/25">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="w-11 h-11 rounded-2xl bg-cream text-terracotta grid place-items-center shrink-0">
            <KeyRound size={20} />
          </span>
          <div>
            <h2 className="font-display text-2xl font-bold leading-none">Code PIN de sécurité</h2>
            <p className="text-xs text-muted mt-1">
              Code à 6 chiffres requis à chaque connexion. 3 mauvais essais bloquent l’accès 15 min avec alerte d’audit.
            </p>
          </div>
        </div>
        <button type="button" className="btn btn-outline !px-4 text-xs shrink-0" onClick={() => setOpen(true)}>
          <KeyRound size={14} />Modifier le code PIN
        </button>
      </div>
      {open && <ChangePinModal onClose={() => setOpen(false)} />}
    </section>
  )
}

export default function Admin() {
  usePageMeta('Accès privé — FamousOutfits', { noindex: true })
  const [checking, setChecking] = useState(isSupabaseConfigured)
  const [role, setRole] = useState<AdminRole | null>(null)
  const [pinVerified, setPinVerified] = useState(false)
  const [tab, setTab] = useState<AdminTab>('categories')
  const [preselectedFormatId, setPreselectedFormatId] = useState<string | null>(null)
  const [pendingReturnsCount, setPendingReturnsCount] = useState(0)

  useEffect(() => {
    if (!role) return
    let active = true
    fetchTicketsAdmin()
      .then((list) => {
        if (active) setPendingReturnsCount(list.filter((t) => t.status === 'rempli').length)
      })
      .catch(() => { /* ignore badge error */ })
    return () => { active = false }
  }, [role, tab])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return
    let active = true
    getAdminRole()
      .then((nextRole) => { if (active) setRole(nextRole) })
      .finally(() => { if (active) setChecking(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) setRole(null)
    })
    return () => { active = false; sub.subscription.unsubscribe() }
  }, [])

  if (!isSupabaseConfigured) return <div className="min-h-screen bg-ivory p-6"><SupabaseNotice title="Connexion Supabase requise" /></div>
  if (checking) {
    return (
      <div className="min-h-screen bg-ivory grid place-items-center" role="status">
        <span className="w-9 h-9 rounded-full border-2 border-rose border-t-terracotta animate-spin" />
      </div>
    )
  }
  if (!role) return <Login onLogin={(nextRole) => { setPinVerified(false); setRole(nextRole) }} />
  if (!pinVerified) {
    return (
      <PinGate
        spaceLabel="Espace Admin"
        onVerified={() => setPinVerified(true)}
        onLogout={() => { setPinVerified(false); setRole(null) }}
      />
    )
  }

  return (
    <div className="min-h-screen bg-ivory">
      <header className="surface-contrast">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 min-h-20 py-3 flex items-center justify-between gap-3">
          <div>
            <p className="font-display font-bold text-2xl">Famous<span className="text-rose italic">Outfits</span></p>
            <p className="text-xs opacity-75 mt-0.5">Espace de gestion</p>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggleCompact />
            {role === 'super_admin' && (
              <Link to="/super-admin" className="btn bg-white/15 text-white hover:bg-white/25 !px-3 text-xs">
                <BarChart3 size={14} /><span className="hidden sm:inline">Super Admin</span>
              </Link>
            )}
            <Link to="/" className="btn bg-white/12 text-white hover:bg-white/20 !px-3 text-xs">
              <ExternalLink size={14} /><span className="hidden sm:inline">Voir le site</span>
            </Link>
            <button type="button" className="btn bg-white/12 text-white hover:bg-white/20 !px-3 text-xs" onClick={() => { clearPinSession(); setPinVerified(false); void signOutAdmin().then(() => setRole(null)) }}>
              <LogOut size={14} /><span className="hidden sm:inline">Quitter</span>
            </button>
          </div>
        </div>
      </header>

      <nav className="bg-surface border-b border-line sticky top-0 z-30" aria-label="Sections de gestion">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex gap-2 overflow-x-auto no-scrollbar py-3">
          {TABS.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`btn !px-4 text-sm shrink-0 ${tab === item.id ? 'btn-primary' : 'btn-outline'}`}
              >
                <Icon size={16} />
                {item.label}
                {item.id === 'tickets' && pendingReturnsCount > 0 && (
                  <span
                    className="min-w-5 h-5 px-1.5 rounded-full bg-blue-600 text-white text-[10px] font-extrabold grid place-items-center"
                    aria-label={`${pendingReturnsCount} retour(s) client`}
                  >
                    {pendingReturnsCount}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        {tab === 'categories' && <CategoriesAdmin />}
        {tab === 'clients' && <ClientsAdmin />}
        {tab === 'tickets' && (
          <TicketsAdmin
            preselectedFormatId={preselectedFormatId}
            onPendingReturnsChange={setPendingReturnsCount}
          />
        )}
        {tab === 'formats' && (
          <MeasurementFormatsAdmin
            onUseFormat={(formatId) => {
              setPreselectedFormatId(formatId)
              setTab('tickets')
            }}
          />
        )}
        {tab === 'collection' && <OutfitAdmin />}
        {tab === 'realisations' && <CreationsAdmin />}
        {tab === 'videos' && <VideosAdmin />}
        {tab === 'references' && <ReferencesAdmin />}
        {tab === 'historique' && <AuditLogPanel />}
        {tab === 'reglages' && <SettingsAdmin />}
      </div>
    </div>
  )
}
