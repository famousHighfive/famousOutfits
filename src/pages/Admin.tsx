import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Check, ClipboardList, ExternalLink, Info, LockKeyhole, LogOut, Play, Ruler, Settings, Shirt, Sparkles } from 'lucide-react'
import CreationsAdmin from '../components/CreationsAdmin'
import MeasurementFormatsAdmin from '../components/MeasurementFormatsAdmin'
import OutfitAdmin from '../components/OutfitAdmin'
import TicketsAdmin from '../components/TicketsAdmin'
import VideosAdmin from '../components/VideosAdmin'
import { ADMIN_PASS, ADMIN_USER, isAdmin, store } from '../lib/store'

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
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [error, setError] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (user === ADMIN_USER && pass === ADMIN_PASS) { localStorage.setItem('famousoutfits_admin', '1'); onLogin() }
    else setError('Identifiants incorrects. En démo : admin / famous2026')
  }
  return (
    <div className="min-h-screen bg-ivory flex items-center justify-center p-4">
      <div className="card p-6 w-full max-w-md animate-fade-up">
        <Link to="/" className="text-terracotta text-sm font-semibold">← FamousOutfits</Link>
        <span className="w-14 h-14 rounded-full bg-cream text-terracotta grid place-items-center mt-6"><LockKeyhole size={25} /></span>
        <h1 className="font-display text-4xl font-bold mt-4">Espace administratrice</h1>
        <p className="text-sm text-muted mt-2 leading-relaxed">Tickets, formats de mesures, collection, réalisations clients et vidéos.</p>
        <form onSubmit={submit} className="space-y-3 mt-5">
          <label className="block text-sm font-semibold">Identifiant<input className="input mt-1" value={user} onChange={(e) => setUser(e.target.value)} autoComplete="username" /></label>
          <label className="block text-sm font-semibold">Mot de passe<input className="input mt-1" type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="current-password" /></label>
          {error && <p className="text-sm text-terracotta" role="alert">{error}</p>}
          <button className="btn btn-primary w-full" type="submit">Se connecter</button>
        </form>
        <p className="text-xs text-muted mt-4 bg-cream p-3 rounded-xl">Démo locale : <strong>admin</strong> / <strong>famous2026</strong>. En production, utilisez Supabase Auth et désactivez les inscriptions.</p>
      </div>
    </div>
  )
}

function SettingsAdmin({ refresh }: { refresh: () => void }) {
  const [form, setForm] = useState({ ...store.settings })
  const [saved, setSaved] = useState(false)
  const save = (event: FormEvent) => {
    event.preventDefault()
    store.update((db) => { db.settings = form })
    setSaved(true); refresh(); setTimeout(() => setSaved(false), 1800)
  }
  const field = (key: keyof typeof form, label: string, placeholder = '') => <label className="block text-sm font-semibold">{label}<input className="input mt-1" value={form[key]} placeholder={placeholder} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></label>
  return (
    <form onSubmit={save} className="card p-5 space-y-4 animate-fade-up">
      <div><h2 className="font-display text-3xl font-bold">Réglages publics</h2><p className="text-sm text-muted mt-1">Ces informations apparaissent dans le menu, la page À propos et les messages WhatsApp.</p></div>
      {field('whatsapp', 'Numéro WhatsApp (format international)', '22997000000')}
      {field('instagram', 'Lien Instagram')}
      {field('tiktok', 'Lien TikTok')}
      {field('youtube', 'Lien YouTube')}
      <label className="block text-sm font-semibold">Texte « À propos »<textarea className="input mt-1 min-h-32" value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} /></label>
      <button className="btn btn-primary w-full" type="submit">{saved ? <><Check size={17} />Enregistré</> : 'Enregistrer les réglages'}</button>
    </form>
  )
}

export default function Admin() {
  const [logged, setLogged] = useState(isAdmin())
  const [tab, setTab] = useState<AdminTab>('tickets')
  const [version, setVersion] = useState(0)
  const refresh = () => setVersion((value) => value + 1)
  if (!logged) return <Login onLogin={() => setLogged(true)} />
  void version
  return (
    <div className="min-h-screen bg-ivory">
      <header className="bg-[#261C25] text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-3">
          <div><p className="font-display font-bold text-2xl">Famous<span className="text-rose italic">Outfits</span></p><p className="text-xs text-stone-300 mt-0.5">Espace administratrice</p></div>
          <div className="flex gap-2"><Link to="/" className="btn !min-h-10 !py-2 !px-3 bg-white/10 text-white text-xs"><ExternalLink size={14} />Voir le site</Link><button className="btn !min-h-10 !py-2 !px-3 bg-white/10 text-white text-xs" onClick={() => { localStorage.removeItem('famousoutfits_admin'); setLogged(false) }}><LogOut size={14} />Quitter</button></div>
        </div>
      </header>
      <nav className="bg-white border-b border-[#E9DDE2] sticky top-0 z-30" aria-label="Sections de l’administration">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex gap-2 overflow-x-auto no-scrollbar py-3">
          {TABS.map((item) => { const Icon = item.icon; return <button key={item.id} onClick={() => setTab(item.id)} className={`btn !min-h-11 !py-2 !px-4 text-sm shrink-0 ${tab === item.id ? 'btn-primary' : 'btn-outline'}`}><Icon size={16} />{item.label}</button> })}
        </div>
      </nav>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        <div className="bg-cream border border-[#E9DDE2] text-muted text-xs p-3 rounded-xl mb-6 flex gap-2"><Info size={16} className="shrink-0 text-terracotta" />Mode démonstration local : les données et images restent dans ce navigateur. Branchez Supabase pour la mise en production.</div>
        {tab === 'tickets' && <TicketsAdmin refresh={refresh} />}
        {tab === 'formats' && <MeasurementFormatsAdmin refresh={refresh} />}
        {tab === 'collection' && <OutfitAdmin refresh={refresh} />}
        {tab === 'clients' && <CreationsAdmin refresh={refresh} />}
        {tab === 'videos' && <VideosAdmin refresh={refresh} />}
        {tab === 'reglages' && <SettingsAdmin refresh={refresh} />}
      </div>
    </div>
  )
}
