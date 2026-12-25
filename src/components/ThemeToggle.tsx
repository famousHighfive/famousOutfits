import { Heart, Moon, Sun } from 'lucide-react'
import { THEME_META, THEME_ORDER, type ThemeMode } from '../theme'
import { useTheme } from './ThemeProvider'

const ICONS: Record<ThemeMode, typeof Sun> = {
  light: Sun,
  dark: Moon,
  mechide: Heart,
}

/** Sélecteur compact dans l'en-tête (cycle Clair → Sombre → Mechide) ou liste complète dans le menu. */
export function ThemeToggleCompact() {
  const { mode, setMode } = useTheme()
  const next = THEME_ORDER[(THEME_ORDER.indexOf(mode) + 1) % THEME_ORDER.length]
  const Icon = ICONS[mode]
  const current = THEME_META[mode]

  return (
    <button
      type="button"
      onClick={() => setMode(next)}
      className="min-h-11 min-w-11 px-2.5 rounded-full border border-line bg-surface text-ink inline-flex items-center justify-center gap-1.5 text-xs font-bold hover:border-terracotta hover:text-terracotta transition cursor-pointer"
      aria-label={`Thème actuel : ${current.label}. Passer au thème ${THEME_META[next].label}`}
      title={`Thème ${current.label} — cliquer pour passer à ${THEME_META[next].label}`}
    >
      <Icon
        size={17}
        className={mode === 'mechide' ? 'text-terracotta fill-terracotta animate-heartbeat-soft' : ''}
      />
      <span className="hidden sm:inline">{current.shortLabel}</span>
    </button>
  )
}

export function ThemePickerGrid() {
  const { mode, setMode } = useTheme()
  return (
    <div className="space-y-2" role="radiogroup" aria-label="Choisir l’ambiance de la plateforme">
      <p className="font-bold text-ink text-sm">Ambiance visuelle</p>
      <div className="grid grid-cols-3 gap-2">
        {THEME_ORDER.map((id) => {
          const item = THEME_META[id]
          const Icon = ICONS[id]
          const active = mode === id
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setMode(id)}
              className={`min-h-16 rounded-2xl border p-2 flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition cursor-pointer ${
                active
                  ? 'border-terracotta bg-cream text-terracotta'
                  : 'border-line bg-surface text-muted hover:text-ink'
              }`}
            >
              <span
                className="w-7 h-7 rounded-full grid place-items-center text-white"
                style={{ background: item.swatch }}
              >
                <Icon size={14} className={id === 'mechide' ? 'fill-white' : ''} />
              </span>
              {item.label}
            </button>
          )
        })}
      </div>
      <p className="text-xs text-muted">
        {mode === 'mechide'
          ? 'Mode Mechide actif — thème Rose d’amour.'
          : THEME_META[mode].description}
      </p>
    </div>
  )
}
