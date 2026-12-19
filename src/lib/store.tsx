import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createLocalRepo, loadLocalData, type Repo } from './repo'
import { clearLocalData, DEFAULT_SETTINGS, hasLocalData, loadSettings, saveSettings, StorageError, storageAvailable, type ImportResult } from './storage'
import { cloudEnabled, loadCloud } from './cloud'
import type { AppData, Assessment, AuthUser, CheckIn, Draft, JournalEntry, Pulse, Settings } from './types'
import { useToast } from '../components/Toast'

export type Mode = 'local' | 'cloud'

interface Store extends AppData {
  // Ajustes
  updateSettings: (patch: Partial<Settings>) => void
  // Evaluaciones
  addAssessment: (a: Assessment) => Promise<boolean>
  deleteAssessment: (id: string) => void
  clearHistory: () => void
  importData: (r: ImportResult) => { added: number; skipped: number }
  togglePlanItem: (id: string, key: string) => void
  // Test en curso
  persistDraft: (d: Draft) => boolean
  discardDraft: () => void
  // Seguimiento
  saveCheckin: (c: CheckIn) => void
  saveJournal: (j: JournalEntry) => void
  deleteJournal: (id: string) => void
  addPulse: (p: Pulse) => void
  deletePulse: (id: string) => void
  // Global
  resetApp: () => Promise<void>
  storageOk: boolean
  isDark: boolean
  // Cuenta
  mode: Mode
  cloudEnabled: boolean
  user: AuthUser | null
  authReady: boolean
  /** Datos cargados (en la nube: primera sincronización recibida). */
  ready: boolean
  syncError: string | null
  pendingMigration: boolean
  resolveMigration: (upload: boolean) => Promise<void>
  signOut: () => Promise<void>
  deleteAccount: () => Promise<void>
  setUserName: (name: string) => void
}

const Ctx = createContext<Store | null>(null)
const emptyData = (): AppData => ({ settings: DEFAULT_SETTINGS, history: [], draft: null, checkins: [], journal: [], pulses: [] })
const THEME_KEY = 'p360:theme'
const migrationKey = (uid: string) => `p360:migration-dismissed:${uid}`

export function StoreProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const [storageOk] = useState(storageAvailable)
  const [data, setData] = useState<AppData>(loadLocalData)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [authReady, setAuthReady] = useState(!cloudEnabled)
  const [ready, setReady] = useState(!cloudEnabled)
  const [syncError, setSyncError] = useState<string | null>(null)
  const [pendingMigration, setPendingMigration] = useState(false)
  const repoRef = useRef<Repo>(createLocalRepo())
  const [mode, setMode] = useState<Mode>('local')
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)

  /** Ejecuta una escritura. En local se espera el resultado; en la nube se confía en la caché offline. */
  const exec = useCallback(
    async (fn: (r: Repo) => Promise<void>, errorMessage = 'No se han podido guardar los cambios.'): Promise<boolean> => {
      const repo = repoRef.current
      const p = fn(repo)
      const onErr = (e: unknown) => {
        console.error(e)
        toast.show(e instanceof StorageError ? e.message : errorMessage, 'error')
      }
      if (repo.kind === 'cloud') {
        p.catch(onErr)
        return true
      }
      try {
        await p
        return true
      } catch (e) {
        onErr(e)
        return false
      }
    },
    [toast],
  )

  // ---------- Autenticación y fuente de datos ----------
  useEffect(() => {
    if (!cloudEnabled) {
      const r = repoRef.current
      return r.subscribe((patch) => setData((d) => ({ ...d, ...patch })))
    }
    let unsubData: (() => void) | null = null
    let unsubAuth: (() => void) | null = null
    let cancelled = false
    loadCloud()
      .then((cloud) => {
        if (cancelled) return
        unsubAuth = cloud.onAuth(async (u) => {
          unsubData?.()
          unsubData = null
          setUser(u)
          setSyncError(null)
          if (!u) {
            repoRef.current = createLocalRepo()
            setMode('local')
            setData(loadLocalData())
            setReady(true)
            setAuthReady(true)
            unsubData = repoRef.current.subscribe((patch) => setData((d) => ({ ...d, ...patch })))
            return
          }
          setReady(false)
          setMode('cloud')
          setData(emptyData())
          const repo = cloud.createCloudRepo(u.uid)
          repoRef.current = repo
          const pending = new Set(['settings', 'history', 'draft', 'checkins', 'journal', 'pulses'])
          unsubData = repo.subscribe(
            (patch) => {
              setData((d) => ({ ...d, ...patch }))
              Object.keys(patch).forEach((k) => pending.delete(k))
              if (pending.size === 0) setReady(true)
            },
            (e) => {
              console.error(e)
              setSyncError('No se ha podido sincronizar con tu cuenta. Los cambios se guardarán cuando vuelva la conexión.')
              setReady(true)
            },
          )
          setAuthReady(true)
          try {
            const local = loadLocalData().settings
            await cloud.ensureUserDoc(u.uid, { ...local, name: u.displayName ?? local.name })
          } catch (e) {
            console.error(e)
          }
          if (hasLocalData() && !localStorage.getItem(migrationKey(u.uid))) setPendingMigration(true)
        })
      })
      .catch((e) => {
        console.error(e)
        setAuthReady(true)
        setReady(true)
      })
    return () => {
      cancelled = true
      unsubAuth?.()
      unsubData?.()
    }
  }, [])

  // ---------- Tema ----------
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const on = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  const { settings } = data
  const isDark = settings.theme === 'dark' || (settings.theme === 'system' && systemDark)
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', isDark)
    root.classList.toggle('reduce-motion', settings.reduceMotion)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#0b0e14' : '#f5f6f8')
    try {
      localStorage.setItem(THEME_KEY, settings.theme)
    } catch {
      /* sin almacenamiento */
    }
  }, [isDark, settings.reduceMotion, settings.theme])

  // ---------- Acciones ----------
  const dataRef = useRef(data)
  dataRef.current = data
  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      const next = { ...dataRef.current.settings, ...patch }
      dataRef.current = { ...dataRef.current, settings: next }
      setData((d) => ({ ...d, settings: { ...d.settings, ...patch } }))
      exec((r) => r.saveSettings(next))
    },
    [exec],
  )

  const value = useMemo<Store>(() => {
    const set = (patch: Partial<AppData>) => setData((d) => ({ ...d, ...patch }))
    /** Al salir de la cuenta, el nombre no se queda visible en este navegador. */
    const forgetLocalName = () => {
      try {
        saveSettings({ ...loadSettings(), name: '' })
      } catch {
        /* sin almacenamiento */
      }
      setData((d) => ({ ...d, settings: { ...d.settings, name: '' } }))
    }
    return {
      ...data,
      updateSettings,
      addAssessment: async (a) => {
        // Nunca se sustituye una evaluación anterior: se añade al historial.
        const ok = await exec((r) => r.putAssessment(a), 'No se ha podido guardar la evaluación.')
        if (ok) set({ history: [...data.history.filter((x) => x.id !== a.id), a].sort((x, y) => x.completedAt.localeCompare(y.completedAt)) })
        return ok
      },
      deleteAssessment: (id) => {
        set({ history: data.history.filter((a) => a.id !== id) })
        exec((r) => r.deleteAssessment(id))
      },
      clearHistory: () => {
        const ids = data.history.map((a) => a.id)
        set({ history: [] })
        exec((r) => r.clearAssessments(ids))
      },
      importData: (imp) => {
        const ids = new Set(data.history.map((a) => a.id))
        const fresh = imp.assessments.filter((a) => !ids.has(a.id))
        const dates = new Set(data.checkins.map((c) => c.date))
        const freshC = imp.checkins.filter((c) => !dates.has(c.date))
        const jIds = new Set(data.journal.map((j) => j.id))
        const freshJ = imp.journal.filter((j) => !jIds.has(j.id))
        const pIds = new Set(data.pulses.map((p) => p.id))
        const freshP = imp.pulses.filter((p) => !pIds.has(p.id))
        set({
          history: [...data.history, ...fresh].sort((a, b) => a.completedAt.localeCompare(b.completedAt)),
          checkins: [...data.checkins, ...freshC].sort((a, b) => a.date.localeCompare(b.date)),
          journal: [...data.journal, ...freshJ].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
          pulses: [...data.pulses, ...freshP].sort((a, b) => a.completedAt.localeCompare(b.completedAt)),
        })
        exec(async (r) => {
          for (const a of fresh) await r.putAssessment(a)
          for (const c of freshC) await r.putCheckin(c)
          for (const j of freshJ) await r.putJournal(j)
          for (const p of freshP) await r.putPulse(p)
        })
        return { added: fresh.length, skipped: imp.assessments.length - fresh.length }
      },
      togglePlanItem: (id, key) => {
        const a = data.history.find((x) => x.id === id)
        if (!a) return
        const next = { ...a, plan: { done: a.plan.done.includes(key) ? a.plan.done.filter((k) => k !== key) : [...a.plan.done, key] } }
        set({ history: data.history.map((x) => (x.id === id ? next : x)) })
        exec((r) => r.putAssessment(next))
      },
      persistDraft: (d) => {
        set({ draft: d })
        if (repoRef.current.kind === 'cloud') {
          repoRef.current.saveDraft(d).catch((e) => {
            console.error(e)
            setSyncError('No se ha podido sincronizar el test en curso.')
          })
          return true
        }
        try {
          // En local la escritura es inmediata: se ejecuta de forma síncrona para poder informar del resultado.
          localStorage.setItem('p360:draft', JSON.stringify(d))
          return true
        } catch {
          toast.show('No se ha podido guardar el progreso en este navegador.', 'error')
          return false
        }
      },
      discardDraft: () => {
        set({ draft: null })
        exec((r) => r.clearDraft())
      },
      saveCheckin: (c) => {
        set({ checkins: [...data.checkins.filter((x) => x.date !== c.date), c].sort((a, b) => a.date.localeCompare(b.date)) })
        exec((r) => r.putCheckin(c), 'No se ha podido guardar el check-in.')
      },
      saveJournal: (j) => {
        set({ journal: [j, ...data.journal.filter((x) => x.id !== j.id)].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) })
        exec((r) => r.putJournal(j), 'No se ha podido guardar la entrada.')
      },
      deleteJournal: (id) => {
        set({ journal: data.journal.filter((j) => j.id !== id) })
        exec((r) => r.deleteJournal(id))
      },
      addPulse: (p) => {
        set({ pulses: [...data.pulses.filter((x) => x.id !== p.id), p].sort((a, b) => a.completedAt.localeCompare(b.completedAt)) })
        exec((r) => r.putPulse(p), 'No se ha podido guardar el mini-test.')
      },
      deletePulse: (id) => {
        set({ pulses: data.pulses.filter((p) => p.id !== id) })
        exec((r) => r.deletePulse(id))
      },
      resetApp: async () => {
        const repo = repoRef.current
        await repo.wipe()
        setData(repo.kind === 'local' ? loadLocalData() : { ...emptyData() })
      },
      storageOk,
      isDark,
      mode,
      cloudEnabled,
      user,
      authReady,
      ready,
      syncError,
      pendingMigration,
      resolveMigration: async (upload) => {
        if (!user) return
        setPendingMigration(false)
        localStorage.setItem(migrationKey(user.uid), '1')
        if (!upload) return
        try {
          const cloud = await loadCloud()
          const local = loadLocalData()
          const n = await cloud.uploadLocalData(user.uid, local, new Set(data.checkins.map((c) => c.date)))
          clearLocalData()
          toast.show(n ? 'Tus datos de este dispositivo se han añadido a tu cuenta.' : 'No había datos nuevos que añadir.')
        } catch (e) {
          console.error(e)
          localStorage.removeItem(migrationKey(user.uid))
          toast.show('No se han podido subir los datos. Inténtalo más tarde.', 'error')
        }
      },
      signOut: async () => {
        const cloud = await loadCloud()
        await cloud.signOut()
        forgetLocalName()
      },
      deleteAccount: async () => {
        const cloud = await loadCloud()
        await cloud.deleteAccount()
        forgetLocalName()
      },
      setUserName: (name) => {
        updateSettings({ name })
        if (user) loadCloud().then((c) => c.updateDisplayName(name)).catch(() => {})
      },
    }
  }, [data, updateSettings, exec, storageOk, isDark, mode, user, authReady, ready, syncError, pendingMigration, toast])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore fuera de StoreProvider')
  return s
}
