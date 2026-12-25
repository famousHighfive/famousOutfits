import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { EMPTY_SETTINGS, fetchSettings, type Settings } from '../lib/store'
import { isSupabaseConfigured } from '../lib/supabase'

interface SettingsContextValue {
  settings: Settings
  loading: boolean
  reload: () => Promise<void>
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: EMPTY_SETTINGS,
  loading: false,
  reload: async () => {},
})

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(EMPTY_SETTINGS)
  const [loading, setLoading] = useState(isSupabaseConfigured)

  const reload = async () => {
    if (!isSupabaseConfigured) return
    try {
      const next = await fetchSettings(true)
      setSettings(next)
    } catch {
      // Conserver les réglages précédents en cas de coupure réseau.
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    fetchSettings()
      .then((next) => { if (active) setSettings(next) })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return (
    <SettingsContext.Provider value={{ settings, loading, reload }}>
      {children}
    </SettingsContext.Provider>
  )
}

export function useSettings() {
  return useContext(SettingsContext)
}
