import { Database } from 'lucide-react'

export default function SupabaseNotice({ title = 'Connexion à l’atelier requise' }: { title?: string }) {
  return (
    <div className="card p-6 sm:p-8 text-center max-w-lg mx-auto my-8 space-y-3">
      <span className="w-12 h-12 rounded-full bg-cream text-terracotta grid place-items-center mx-auto">
        <Database size={22} />
      </span>
      <h2 className="font-display text-3xl font-bold">{title}</h2>
      <p className="text-sm text-muted leading-relaxed">
        Les variables <code className="px-1.5 py-0.5 rounded bg-cream text-ink text-xs">VITE_SUPABASE_URL</code> et{' '}
        <code className="px-1.5 py-0.5 rounded bg-cream text-ink text-xs">VITE_SUPABASE_ANON_KEY</code> ne sont pas encore renseignées dans{' '}
        <code className="px-1.5 py-0.5 rounded bg-cream text-ink text-xs">.env.local</code>.
      </p>
    </div>
  )
}
