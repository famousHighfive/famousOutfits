import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { THEME_META, THEME_STORAGE_KEY, type ThemeMode } from '../theme'

interface ThemeContextValue {
  mode: ThemeMode
  setMode: (mode: ThemeMode) => void
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'light',
  setMode: () => {},
})

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'light' || saved === 'dark' || saved === 'mechide') return saved
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark'
  } catch { /* localStorage indisponible */ }
  return 'light'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(getInitialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = mode
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', THEME_META[mode].themeColor)
    try {
      localStorage.setItem(THEME_STORAGE_KEY, mode)
    } catch { /* ignore */ }
  }, [mode])

  const setMode = (next: ThemeMode) => setModeState(next)

  return (
    <ThemeContext.Provider value={{ mode, setMode }}>
      {mode === 'mechide' && <MechidePetals />}
      {children}
    </ThemeContext.Provider>
  )
}

/** Décoration romantique ultra-légère en CSS pur pour le mode Mechide (Rose d'amour). */
function MechidePetals() {
  const petals = [
    { left: '6%', delay: '0s', duration: '18s', size: 12 },
    { left: '22%', delay: '5s', duration: '22s', size: 9 },
    { left: '41%', delay: '2s', duration: '20s', size: 14 },
    { left: '64%', delay: '8s', duration: '24s', size: 10 },
    { left: '83%', delay: '3s', duration: '19s', size: 13 },
    { left: '94%', delay: '11s', duration: '21s', size: 9 },
  ]
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {petals.map((petal, index) => (
        <span
          key={index}
          className="animate-petal absolute -top-6 rounded-full"
          style={{
            left: petal.left,
            width: petal.size,
            height: petal.size * 1.35,
            borderRadius: '60% 40% 60% 40% / 70% 50% 50% 30%',
            background: index % 2 === 0 ? 'rgba(229, 98, 152, 0.22)' : 'rgba(246, 178, 204, 0.34)',
            animationDuration: petal.duration,
            animationDelay: petal.delay,
          }}
        />
      ))}
    </div>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
