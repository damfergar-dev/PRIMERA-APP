/**
 * Capa de persistencia. La app trabaja siempre con un estado en memoria (AppData)
 * y delega las escrituras en un repositorio:
 *  - LocalRepo: modo invitado, localStorage del navegador.
 *  - CloudRepo (cloud/firestore.ts): cuenta de usuario, Firestore con caché offline.
 */
import {
  clearDraft,
  loadCheckins,
  loadDraft,
  loadHistory,
  loadJournal,
  loadPulses,
  loadSettings,
  resetAll,
  saveCheckins,
  saveDraft,
  saveHistory,
  saveJournal,
  savePulses,
  saveSettings,
} from './storage'
import type { AppData, Assessment, CheckIn, Draft, JournalEntry, Pulse, Settings } from './types'

export interface Repo {
  kind: 'local' | 'cloud'
  /** Suscribe a cambios externos (otra pestaña u otro dispositivo). Devuelve la función para cancelar. */
  subscribe(cb: (patch: Partial<AppData>) => void, onError?: (e: unknown) => void): () => void
  saveSettings(s: Settings): Promise<void>
  putAssessment(a: Assessment): Promise<void>
  deleteAssessment(id: string): Promise<void>
  clearAssessments(ids: string[]): Promise<void>
  saveDraft(d: Draft): Promise<void>
  clearDraft(): Promise<void>
  putCheckin(c: CheckIn): Promise<void>
  putJournal(j: JournalEntry): Promise<void>
  deleteJournal(id: string): Promise<void>
  putPulse(p: Pulse): Promise<void>
  deletePulse(id: string): Promise<void>
  /** Borra todos los datos del repositorio (no la cuenta). */
  wipe(): Promise<void>
}

export function loadLocalData(): AppData {
  return {
    settings: loadSettings(),
    history: loadHistory(),
    draft: loadDraft(),
    checkins: loadCheckins(),
    journal: loadJournal(),
    pulses: loadPulses(),
  }
}

const upsert = <T,>(list: T[], item: T, key: (x: T) => string) => [...list.filter((x) => key(x) !== key(item)), item]

export function createLocalRepo(): Repo {
  // Las escrituras son síncronas; se envuelven en promesas para compartir interfaz con la nube.
  const run = (fn: () => void) =>
    new Promise<void>((resolve, reject) => {
      try {
        fn()
        resolve()
      } catch (e) {
        reject(e)
      }
    })
  return {
    kind: 'local',
    subscribe(cb) {
      const on = (e: StorageEvent) => {
        if (e.key?.startsWith('p360:')) cb(loadLocalData())
      }
      window.addEventListener('storage', on)
      return () => window.removeEventListener('storage', on)
    },
    saveSettings: (s) => run(() => saveSettings(s)),
    putAssessment: (a) =>
      run(() => saveHistory(upsert(loadHistory(), a, (x) => x.id).sort((x, y) => x.completedAt.localeCompare(y.completedAt)))),
    deleteAssessment: (id) => run(() => saveHistory(loadHistory().filter((a) => a.id !== id))),
    clearAssessments: (ids) => run(() => saveHistory(loadHistory().filter((a) => !ids.includes(a.id)))),
    saveDraft: (d) => run(() => saveDraft(d)),
    clearDraft: () => run(() => clearDraft()),
    putCheckin: (c) => run(() => saveCheckins(upsert(loadCheckins(), c, (x) => x.date))),
    putJournal: (j) => run(() => saveJournal(upsert(loadJournal(), j, (x) => x.id))),
    deleteJournal: (id) => run(() => saveJournal(loadJournal().filter((j) => j.id !== id))),
    putPulse: (p) => run(() => savePulses(upsert(loadPulses(), p, (x) => x.id))),
    deletePulse: (id) => run(() => savePulses(loadPulses().filter((p) => p.id !== id))),
    wipe: () => run(() => resetAll()),
  }
}
