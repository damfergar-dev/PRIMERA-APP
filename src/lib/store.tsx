import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  clearDraft,
  loadDraft,
  loadHistory,
  loadSettings,
  resetAll,
  saveDraft,
  saveHistory,
  saveSettings,
  StorageError,
  storageAvailable,
} from './storage'
import type { Assessment, Draft, Settings } from './types'
import { useToast } from '../components/Toast'

interface Store {
  settings: Settings
  updateSettings: (patch: Partial<Settings>) => void
  history: Assessment[]
  addAssessment: (a: Assessment) => boolean
  deleteAssessment: (id: string) => void
  clearHistory: () => void
  importAssessments: (list: Assessment[]) => { added: number; skipped: number }
  togglePlanItem: (id: string, key: string) => void
  draft: Draft | null
  persistDraft: (d: Draft) => boolean
  discardDraft: () => void
  resetApp: () => void
  storageOk: boolean
  isDark: boolean
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const [storageOk] = useState(storageAvailable)
  const [settings, setSettings] = useState<Settings>(loadSettings)
  const [history, setHistory] = useState<Assessment[]>(loadHistory)
  const [draft, setDraft] = useState<Draft | null>(loadDraft)
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)

  const guarded = useCallback(
    (fn: () => void): boolean => {
      try {
        fn()
        return true
      } catch (e) {
        toast.show(e instanceof StorageError ? e.message : 'No se han podido guardar los cambios.', 'error')
        return false
      }
    },
    [toast],
  )

  // Tema y preferencias visuales
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const on = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  const isDark = settings.theme === 'dark' || (settings.theme === 'system' && systemDark)
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', isDark)
    root.classList.toggle('reduce-motion', settings.reduceMotion)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#0b0e14' : '#f5f6f8')
  }, [isDark, settings.reduceMotion])

  // Sincronización entre pestañas
  useEffect(() => {
    const on = (e: StorageEvent) => {
      if (!e.key?.startsWith('p360:')) return
      setSettings(loadSettings())
      setHistory(loadHistory())
      setDraft(loadDraft())
    }
    window.addEventListener('storage', on)
    return () => window.removeEventListener('storage', on)
  }, [])

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch }
        guarded(() => saveSettings(next))
        return next
      })
    },
    [guarded],
  )

  const commitHistory = useCallback(
    (next: Assessment[]) => {
      const ok = guarded(() => saveHistory(next))
      if (ok) setHistory(next)
      return ok
    },
    [guarded],
  )

  const addAssessment = useCallback(
    (a: Assessment) => {
      // Nunca se sustituye una evaluación anterior: se añade al historial.
      const next = [...loadHistory().filter((x) => x.id !== a.id), a]
      return commitHistory(next)
    },
    [commitHistory],
  )

  const value = useMemo<Store>(
    () => ({
      settings,
      updateSettings,
      history,
      addAssessment,
      deleteAssessment: (id) => commitHistory(history.filter((a) => a.id !== id)),
      clearHistory: () => commitHistory([]),
      importAssessments: (list) => {
        const ids = new Set(history.map((a) => a.id))
        const fresh = list.filter((a) => !ids.has(a.id))
        const next = [...history, ...fresh].sort((a, b) => a.completedAt.localeCompare(b.completedAt))
        commitHistory(next)
        return { added: fresh.length, skipped: list.length - fresh.length }
      },
      togglePlanItem: (id, key) => {
        commitHistory(
          history.map((a) =>
            a.id !== id
              ? a
              : { ...a, plan: { done: a.plan.done.includes(key) ? a.plan.done.filter((k) => k !== key) : [...a.plan.done, key] } },
          ),
        )
      },
      draft,
      persistDraft: (d) => {
        const ok = guarded(() => saveDraft(d))
        setDraft(d)
        return ok
      },
      discardDraft: () => {
        clearDraft()
        setDraft(null)
      },
      resetApp: () => {
        resetAll()
        setSettings(loadSettings())
        setHistory([])
        setDraft(null)
      },
      storageOk,
      isDark,
    }),
    [settings, updateSettings, history, addAssessment, commitHistory, draft, guarded, storageOk, isDark],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore fuera de StoreProvider')
  return s
}
