import { BarChart3, Calendar, ClipboardList, ExternalLink, Eye, History, Layers, LockKeyhole, LogOut, Monitor, Play, RefreshCw, Shirt, Smartphone, Sparkles, Tag, Users } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import AuditLogPanel from '../components/AuditLogPanel'
import PinGate, { clearPinSession } from '../components/PinGate'
import SupabaseNotice from '../components/SupabaseNotice'
import { ThemeToggleCompact } from '../components/ThemeToggle'
import { useToast } from '../components/ToastProvider'
import { usePageMeta } from '../lib/meta'
import {
  fetchSuperAdminStats,
  getAdminRole,
  signInAdmin,
  signOutAdmin,
  type AdminRole,
  type SuperAdminStats,
} from '../lib/store'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

const PAGE_LABELS: Record<string, string> = {
  '/': 'Accueil',
  '/collection': 'Collection',
  '/realisations': 'Réalisations',
  '/videos': 'Vidéos',
  '/a-propos': 'À propos',
}

function prettyPath(path: string): string {
  if (PAGE_LABELS[path]) return PAGE_LABELS[path]
  if (path.startsWith('/collection/')) return 'Fiche tenue'
  if (path.startsWith('/realisations/')) return 'Fiche réalisation'
  if (path.startsWith('/videos/')) return 'Lecteur vidéo'
  return path
}

function SuperLogin({ onLogin }: { onLogin: (role: AdminRole) => void }) {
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
      if (role !== 'super_admin') {
        await signOutAdmin()
        setError('Accès réservé au super administrateur.')
        return
      }
      toast.success('Bienvenue sur le tableau de bord Super Admin.')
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
        <h1 className="font-display text-4xl font-bold mt-4">Super Admin</h1>
        <p className="text-sm text-muted mt-2">Accès propriétaire pour le suivi des visites et la supervision globale.</p>
        <form onSubmit={(e) => void submit(e)} className="space-y-3 mt-5">
          <label className="block text-sm font-semibold">
            Adresse email
            <input className="input mt-1" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="votre@email.com" />
          </label>
          <label className="block text-sm font-semibold">
            Mot de passe
            <input className="input mt-1" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Votre mot de passe" />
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

export default function SuperAdmin() {
  usePageMeta('Super Admin — FamousOutfits', { noindex: true })
  const toast = useToast()
  const [checking, setChecking] = useState(isSupabaseConfigured)
  const [role, setRole] = useState<AdminRole | null>(null)
  const [pinVerified, setPinVerified] = useState(false)
  const [superTab, setSuperTab] = useState<'stats' | 'historique'>('stats')
  const [stats, setStats] = useState<SuperAdminStats | null>(null)
  const [loadingStats, setLoadingStats] = useState(false)
  const [statsError, setStatsError] = useState('')

  const loadStats = async () => {
    setLoadingStats(true)
    setStatsError('')
    try {
      setStats(await fetchSuperAdminStats())
    } catch (cause) {
      const msg = cause instanceof Error ? cause.message : 'Chargement des stats impossible.'
      setStatsError(msg)
      toast.error(msg)
    } finally {
      setLoadingStats(false)
    }
  }

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return
    let active = true
    getAdminRole()
      .then((nextRole) => {
        if (!active) return
        setRole(nextRole)
        if (nextRole === 'super_admin') void loadStats()
      })
      .finally(() => { if (active) setChecking(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) { setRole(null); setStats(null) }
    })
    return () => { active = false; sub.subscription.unsubscribe() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!isSupabaseConfigured) return <div className="min-h-screen bg-ivory p-6"><SupabaseNotice title="Connexion Supabase requise" /></div>
  if (checking) {
    return (
      <div className="min-h-screen bg-ivory grid place-items-center" role="status">
        <span className="w-9 h-9 rounded-full border-2 border-rose border-t-terracotta animate-spin" />
      </div>
    )
  }
  if (role !== 'super_admin') {
    return (
      <SuperLogin
        onLogin={(nextRole) => {
          setPinVerified(false)
          setRole(nextRole)
          void loadStats()
        }}
      />
    )
  }

  if (!pinVerified) {
    return (
      <PinGate
        spaceLabel="Super Admin"
        onVerified={() => setPinVerified(true)}
        onLogout={() => { setPinVerified(false); setRole(null); setStats(null) }}
      />
    )
  }

  const maxDaily = Math.max(1, ...(stats?.daily.map((d) => d.count) ?? [0]))
  const totalDevices = (stats?.mobileVisits ?? 0) + (stats?.desktopVisits ?? 0)
  const mobilePct = totalDevices > 0 ? Math.round(((stats?.mobileVisits ?? 0) / totalDevices) * 100) : 0

  return (
    <div className="min-h-screen bg-ivory">
      <header className="surface-contrast">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-20 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-white/15 text-rose grid place-items-center shrink-0">
              <BarChart3 size={20} />
            </span>
            <div>
              <p className="font-display font-bold text-2xl leading-none">Super Admin</p>
              <p className="text-xs opacity-75 mt-0.5">Supervision & statistiques · FamousOutfits</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggleCompact />
            <Link to="/admin" className="btn bg-white/12 text-white hover:bg-white/20 !px-3 text-xs">
              Gérer le site
            </Link>
            <Link to="/" className="btn bg-white/12 text-white hover:bg-white/20 !px-3 text-xs">
              <ExternalLink size={14} /><span className="hidden sm:inline">Voir le site</span>
            </Link>
            <button type="button" className="btn bg-white/12 text-white hover:bg-white/20 !px-3 text-xs" onClick={() => { clearPinSession(); setPinVerified(false); void signOutAdmin().then(() => setRole(null)) }}>
              <LogOut size={14} /><span className="hidden sm:inline">Quitter</span>
            </button>
          </div>
        </div>
      </header>

      <nav className="bg-surface border-b border-line sticky top-0 z-30" aria-label="Sections Super Admin">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex gap-2 py-3">
          <button type="button" onClick={() => setSuperTab('stats')} className={`btn !px-4 text-sm ${superTab === 'stats' ? 'btn-primary' : 'btn-outline'}`}>
            <BarChart3 size={16} />Statistiques
          </button>
          <button type="button" onClick={() => setSuperTab('historique')} className={`btn !px-4 text-sm ${superTab === 'historique' ? 'btn-primary' : 'btn-outline'}`}>
            <History size={16} />Historique
          </button>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {superTab === 'historique' ? (
          <AuditLogPanel />
        ) : (
          <>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-4xl font-bold">Vue d’ensemble</h1>
            <p className="text-sm text-muted">Visites anonymes (sans IP ni données personnelles) et état du contenu.</p>
          </div>
          <button type="button" className="btn btn-outline text-xs" disabled={loadingStats} onClick={() => void loadStats()}>
            <RefreshCw size={15} className={loadingStats ? 'animate-spin' : ''} />
            Actualiser
          </button>
        </div>

        {statsError && (
          <div className="card p-4 text-sm text-terracotta border-terracotta/40" role="alert">
            {statsError}
          </div>
        )}

        {stats && (
          <>
            {/* KPIs visites */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <article className="card p-5 space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5"><Eye size={14} className="text-terracotta" />Total visites</p>
                <p className="font-display text-4xl font-bold text-ink">{stats.totalVisits}</p>
              </article>
              <article className="card p-5 space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5"><Calendar size={14} className="text-terracotta" />Aujourd’hui</p>
                <p className="font-display text-4xl font-bold text-terracotta">{stats.todayVisits}</p>
              </article>
              <article className="card p-5 space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5"><BarChart3 size={14} className="text-terracotta" />7 derniers jours</p>
                <p className="font-display text-4xl font-bold text-ink">{stats.weekVisits}</p>
              </article>
              <article className="card p-5 space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5"><Smartphone size={14} className="text-terracotta" />Part mobile</p>
                <p className="font-display text-4xl font-bold text-ink">{totalDevices > 0 ? `${mobilePct}%` : '—'}</p>
              </article>
            </div>

            {/* Graphique 7 jours + Appareils */}
            <div className="grid lg:grid-cols-[1.4fr_0.6fr] gap-4">
              <section className="card p-5 sm:p-6 space-y-4">
                <h2 className="font-display text-2xl font-bold">Visites des 7 derniers jours</h2>
                <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
                  {stats.daily.map((d) => {
                    const heightPct = Math.max(6, Math.round((d.count / maxDaily) * 100))
                    return (
                      <div key={d.day} className="flex flex-col items-center justify-end h-full gap-1.5">
                        <span className="text-[11px] font-bold text-ink">{d.count}</span>
                        <div className="w-full max-w-10 rounded-t-xl bg-terracotta/85 transition-all" style={{ height: `${heightPct}%` }} />
                        <span className="text-[10px] text-muted font-semibold">{d.day}</span>
                      </div>
                    )
                  })}
                </div>
              </section>

              <section className="card p-5 sm:p-6 space-y-4">
                <h2 className="font-display text-2xl font-bold">Appareils</h2>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="inline-flex items-center gap-2 font-semibold"><Smartphone size={16} className="text-terracotta" />Mobile</span>
                    <span className="font-bold">{stats.mobileVisits}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-cream overflow-hidden">
                    <div className="h-full bg-terracotta rounded-full" style={{ width: `${mobilePct}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-sm pt-1">
                    <span className="inline-flex items-center gap-2 font-semibold"><Monitor size={16} className="text-muted" />Ordinateur</span>
                    <span className="font-bold">{stats.desktopVisits}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-cream overflow-hidden">
                    <div className="h-full bg-ink/60 rounded-full" style={{ width: `${totalDevices > 0 ? 100 - mobilePct : 0}%` }} />
                  </div>
                </div>
              </section>
            </div>

            {/* Pages les plus visitées + Statistiques de contenu */}
            <div className="grid lg:grid-cols-2 gap-4">
              <section className="card p-5 sm:p-6 space-y-3">
                <h2 className="font-display text-2xl font-bold">Pages les plus consultées</h2>
                {stats.topPages.length === 0 ? (
                  <p className="text-sm text-muted">Aucune visite enregistrée pour le moment.</p>
                ) : (
                  <ul className="divide-y divide-line/70">
                    {stats.topPages.map((p) => (
                      <li key={p.path} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                        <span className="truncate font-medium">{prettyPath(p.path)}</span>
                        <span className="chip bg-cream text-terracotta shrink-0">{p.count}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="card p-5 sm:p-6 space-y-3">
                <h2 className="font-display text-2xl font-bold">Activité de la plateforme</h2>
                <div className="grid grid-cols-2 gap-2.5 text-sm">
                  <div className="bg-cream rounded-2xl p-3 flex items-center gap-2.5">
                    <Tag size={17} className="text-terracotta shrink-0" />
                    <div><p className="font-bold leading-none">{stats.counts.categories}</p><p className="text-[11px] text-muted mt-0.5">Catégories</p></div>
                  </div>
                  <div className="bg-cream rounded-2xl p-3 flex items-center gap-2.5">
                    <Shirt size={17} className="text-terracotta shrink-0" />
                    <div><p className="font-bold leading-none">{stats.counts.outfitsPublished} / {stats.counts.outfitsTotal}</p><p className="text-[11px] text-muted mt-0.5">Tenues publiées</p></div>
                  </div>
                  <div className="bg-cream rounded-2xl p-3 flex items-center gap-2.5">
                    <Sparkles size={17} className="text-terracotta shrink-0" />
                    <div><p className="font-bold leading-none">{stats.counts.creationsPublished} / {stats.counts.creationsTotal}</p><p className="text-[11px] text-muted mt-0.5">Réalisations</p></div>
                  </div>
                  <div className="bg-cream rounded-2xl p-3 flex items-center gap-2.5">
                    <Play size={17} className="text-terracotta shrink-0" />
                    <div><p className="font-bold leading-none">{stats.counts.videosPublished} / {stats.counts.videosTotal}</p><p className="text-[11px] text-muted mt-0.5">Vidéos</p></div>
                  </div>
                  <div className="bg-cream rounded-2xl p-3 flex items-center gap-2.5">
                    <Users size={17} className="text-terracotta shrink-0" />
                    <div><p className="font-bold leading-none">{stats.counts.clients}</p><p className="text-[11px] text-muted mt-0.5">Fiches clientes</p></div>
                  </div>
                  <div className="bg-cream rounded-2xl p-3 flex items-center gap-2.5">
                    <Layers size={17} className="text-terracotta shrink-0" />
                    <div><p className="font-bold leading-none">{stats.counts.formats}</p><p className="text-[11px] text-muted mt-0.5">Formats</p></div>
                  </div>
                </div>
                <div className="bg-surface border border-line rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold"><ClipboardList size={15} className="text-terracotta" />Tickets</span>
                  <div className="flex gap-2">
                    <span className="chip bg-amber-100 text-amber-800">{stats.counts.ticketsPending} en attente</span>
                    <span className="chip bg-blue-100 text-blue-800">{stats.counts.ticketsReceived} reçus</span>
                    <span className="chip bg-emerald-100 text-emerald-800">{stats.counts.ticketsVerified} vérifiés</span>
                  </div>
                </div>
              </section>
            </div>
          </>
        )}
          </>
        )}
      </main>
    </div>
  )
}
