import { Check, ClipboardList, ExternalLink, LockKeyhole, LogOut, Play, Ruler, Settings, Shirt, Sparkles } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import AgossiAvatar from '../components/AgossiAvatar'
import CreationsAdmin from '../components/CreationsAdmin'
import MeasurementFormatsAdmin from '../components/MeasurementFormatsAdmin'
import OutfitAdmin from '../components/OutfitAdmin'
import { useSettings } from '../components/SettingsContext'
import SupabaseNotice from '../components/SupabaseNotice'
import { ThemeToggleCompact } from '../components/ThemeToggle'
import TicketsAdmin from '../components/TicketsAdmin'
import VideosAdmin from '../components/VideosAdmin'
import { usePageMeta } from '../lib/meta'
import { checkIsAdmin, fetchSettings, saveSettingsAdmin, signInAdmin, signOutAdmin, type Settings as SettingsData } from '../lib/store'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { safeExternalUrl } from '../theme'

type AdminTab = 'tickets' | 'formats' | 'collection' | 'clients' | 'videos' | 'reglages'

const TABS = [
  { id: 'tickets', label: 'Tickets', icon: ClipboardList },
  { id: 'formats', label: 'Formats', icon: Ruler },
  { id: 'collection', label: 'Collection', icon: Shirt },
  { id: 'clients', label: 'Clients', icon: Sparkles },
  { id: 'videos', label: 'Vidéos', icon: Play },
  { id: 'reglages', label: 'Réglages', icon: Settings },
] as const

function Login({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await signInAdmin(email, password)
      onLogin()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Connexion impossible.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-ivory flex items-center justify-center p-4">
      <div className="card p-6 sm:p-7 w-full max-w-md animate-fade-up">
        <div className="flex items-center justify-between">
          <Link to="/" className="text-terracotta text-sm font-semibold min-h-11 inline-flex items-center">
            ← FamousOutfits
          </Link>
          <ThemeToggleCompact />
        </div>
        <span className="w-14 h-14 rounded-full bg-cream text-terracotta grid place-items-center mt-4">
          <LockKeyhole size={25} />
        </span>
        <h1 className="font-display text-4xl font-bold mt-4">Espace administratrice</h1>
        <p className="text-sm text-muted mt-2 leading-relaxed">
          Connectez-vous avec votre compte administrateur Supabase Auth.
        </p>
        <form onSubmit={(e) => void submit(e)} className="space-y-3 mt-5">
          <label className="block text-sm font-semibold">
            Email
            <input
              className="input mt-1"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="mechide@exemple.com"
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
              onChange={(event) => setPassword(event.target.value)}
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
  const [form, setForm] = useState<SettingsData | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchSettings(true)
      .then((data) => setForm(data))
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
    event.preventDefault()
    setError('')
    for (const key of ['instagram', 'tiktok', 'youtube'] as const) {
      if (form[key].trim() && !safeExternalUrl(form[key])) {
        setError(`Le lien ${key} doit commencer par https:// ou http://.`)
        return
      }
    }
    setSaving(true)
    try {
      await saveSettingsAdmin(form)
      await reload()
      setSaved(true)
      setTimeout(() => setSaved(false), 1800)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Enregistrement impossible.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={(e) => void save(e)} className="card p-5 space-y-4 animate-fade-up">
      <div>
        <h2 className="font-display text-3xl font-bold">Réglages publics & Agossi</h2>
        <p className="text-sm text-muted mt-1">
          Ces informations alimentent la vitrine, les messages WhatsApp et l’assistante IA Agossi.
        </p>
      </div>

      <label className="block text-sm font-semibold">
        Numéro WhatsApp (format international, sans + ni espaces)
        <input
          className="input mt-1"
          value={form.whatsapp}
          placeholder="229XXXXXXXX"
          onChange={(event) => setForm({ ...form, whatsapp: event.target.value })}
        />
      </label>

      <div className="grid sm:grid-cols-3 gap-3">
        <label className="block text-sm font-semibold">
          Instagram
          <input className="input mt-1" type="url" value={form.instagram} placeholder="https://instagram.com/..." onChange={(e) => setForm({ ...form, instagram: e.target.value })} />
        </label>
        <label className="block text-sm font-semibold">
          TikTok
          <input className="input mt-1" type="url" value={form.tiktok} placeholder="https://tiktok.com/@..." onChange={(e) => setForm({ ...form, tiktok: e.target.value })} />
        </label>
        <label className="block text-sm font-semibold">
          YouTube
          <input className="input mt-1" type="url" value={form.youtube} placeholder="https://youtube.com/@..." onChange={(e) => setForm({ ...form, youtube: e.target.value })} />
        </label>
      </div>

      <label className="block text-sm font-semibold">
        Texte « À propos »
        <textarea
          className="input mt-1 min-h-32"
          value={form.about}
          onChange={(event) => setForm({ ...form, about: event.target.value })}
          placeholder="Votre parcours, vos inspirations et votre atelier…"
        />
      </label>

      <section className="bg-cream rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-3">
          <AgossiAvatar size={42} />
          <div>
            <h3 className="font-semibold">Assistante IA — Agossi (Qwen)</h3>
            <p className="text-xs text-muted">Activez ou personnalisez son accueil sur le site.</p>
          </div>
        </div>
        <label className="flex items-center gap-3 min-h-11 text-sm font-semibold cursor-pointer">
          <input
            type="checkbox"
            className="w-5 h-5 accent-terracotta"
            checked={form.assistantEnabled}
            onChange={(event) => setForm({ ...form, assistantEnabled: event.target.checked })}
          />
          Activer le bouton de chat Agossi
        </label>
        <label className="block text-sm font-semibold">
          Message d’accueil d’Agossi
          <textarea
            className="input mt-1 min-h-20"
            value={form.assistantWelcome}
            onChange={(event) => setForm({ ...form, assistantWelcome: event.target.value })}
          />
        </label>
      </section>

      {error && <p className="text-sm text-terracotta" role="alert">{error}</p>}
      <button className="btn btn-primary w-full" type="submit" disabled={saving}>
        {saved ? <><Check size={17} />Enregistré</> : saving ? 'Enregistrement…' : 'Enregistrer les réglages'}
      </button>
    </form>
  )
}

export default function Admin() {
  usePageMeta('Administration — FamousOutfits', { noindex: true })
  const [checking, setChecking] = useState(isSupabaseConfigured)
  const [logged, setLogged] = useState(false)
  const [tab, setTab] = useState<AdminTab>('tickets')

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return
    let active = true
    checkIsAdmin()
      .then((ok) => { if (active) setLogged(ok) })
      .finally(() => { if (active) setChecking(false) })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) setLogged(false)
    })
    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [])

  if (!isSupabaseConfigured) return <div className="min-h-screen bg-ivory p-6"><SupabaseNotice title="Administration Supabase requise" /></div>
  if (checking) {
    return (
      <div className="min-h-screen bg-ivory grid place-items-center" role="status" aria-label="Vérification de session">
        <span className="w-9 h-9 rounded-full border-2 border-rose border-t-terracotta animate-spin" />
      </div>
    )
  }
  if (!logged) return <Login onLogin={() => setLogged(true)} />

  return (
    <div className="min-h-screen bg-ivory">
      <header className="surface-contrast">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 min-h-20 py-3 flex items-center justify-between gap-3">
          <div>
            <p className="font-display font-bold text-2xl">Famous<span className="text-rose italic">Outfits</span></p>
            <p className="text-xs opacity-75 mt-0.5">Espace administratrice</p>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggleCompact />
            <Link to="/" className="btn bg-white/12 text-white hover:bg-white/20 !px-3 text-xs">
              <ExternalLink size={14} />
              <span className="hidden sm:inline">Voir le site</span>
            </Link>
            <button
              type="button"
              className="btn bg-white/12 text-white hover:bg-white/20 !px-3 text-xs"
              onClick={() => { void signOutAdmin().then(() => setLogged(false)) }}
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Quitter</span>
            </button>
          </div>
        </div>
      </header>

      <nav className="bg-surface border-b border-line sticky top-0 z-30" aria-label="Sections de l’administration">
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
              </button>
            )
          })}
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        {tab === 'tickets' && <TicketsAdmin />}
        {tab === 'formats' && <MeasurementFormatsAdmin />}
        {tab === 'collection' && <OutfitAdmin />}
        {tab === 'clients' && <CreationsAdmin />}
        {tab === 'videos' && <VideosAdmin />}
        {tab === 'reglages' && <SettingsAdmin />}
      </div>
    </div>
  )
}
