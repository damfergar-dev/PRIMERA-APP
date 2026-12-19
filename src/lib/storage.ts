/**
 * Persistencia local (localStorage) y utilidades de validación.
 * Se usa en modo invitado (sin cuenta). Con cuenta, los datos se guardan en la nube (ver cloud/).
 */
import { QUESTIONS, QUESTIONNAIRE_VERSION, DIMENSION_ORDER } from '../data/questions'
import { buildProfile, computeScores, isLikert } from './scoring'
import type { Answers, Assessment, CheckIn, Draft, JournalEntry, Pulse, Settings } from './types'

const KEYS = {
  settings: 'p360:settings',
  history: 'p360:history',
  draft: 'p360:draft',
  checkins: 'p360:checkins',
  journal: 'p360:journal',
  pulses: 'p360:pulses',
} as const

export const DEFAULT_SETTINGS: Settings = {
  name: '',
  theme: 'system',
  reduceMotion: false,
  autoAdvance: true,
  showDimensionInTest: true,
  showNumericScores: true,
}

export class StorageError extends Error {}

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (e) {
    throw new StorageError(
      e instanceof DOMException && e.name === 'QuotaExceededError'
        ? 'El almacenamiento local está lleno. Exporta y elimina evaluaciones antiguas.'
        : 'No se han podido guardar los datos en este navegador.',
    )
  }
}

export function storageAvailable(): boolean {
  try {
    const k = 'p360:probe'
    localStorage.setItem(k, '1')
    localStorage.removeItem(k)
    return true
  } catch {
    return false
  }
}

export const uid = () =>
  (typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`)

// ---------- Settings ----------
export function loadSettings(): Settings {
  return { ...DEFAULT_SETTINGS, ...(read<Partial<Settings>>(KEYS.settings) ?? {}) }
}
export function saveSettings(s: Settings) {
  write(KEYS.settings, s)
}

// ---------- Draft ----------
export function loadDraft(): Draft | null {
  const d = read<Draft>(KEYS.draft)
  if (!d || typeof d !== 'object' || !d.answers) return null
  const answers: Answers = {}
  for (const q of QUESTIONS) if (isLikert(d.answers[q.id])) answers[q.id] = d.answers[q.id]
  return { ...d, answers, currentIndex: Math.min(Math.max(0, d.currentIndex | 0), QUESTIONS.length - 1) }
}
export function saveDraft(d: Draft) {
  write(KEYS.draft, d)
}
export function clearDraft() {
  localStorage.removeItem(KEYS.draft)
}
export function newDraft(): Draft {
  const now = new Date().toISOString()
  return { id: uid(), startedAt: now, updatedAt: now, answers: {}, currentIndex: 0 }
}

// ---------- History ----------
export function loadHistory(): Assessment[] {
  const list = read<Assessment[]>(KEYS.history)
  if (!Array.isArray(list)) return []
  return list
    .filter(isValidAssessment)
    .map(normalizeAssessment)
    .sort((a, b) => a.completedAt.localeCompare(b.completedAt))
}
export function saveHistory(list: Assessment[]) {
  write(KEYS.history, list)
}

export function createAssessment(draft: Draft): Assessment {
  const scores = computeScores(draft.answers) // lanza si faltan respuestas
  const profile = buildProfile(scores)
  return {
    id: draft.id,
    questionnaireVersion: QUESTIONNAIRE_VERSION,
    startedAt: draft.startedAt,
    completedAt: new Date().toISOString(),
    answers: { ...draft.answers },
    scores,
    summary: { profileTitle: profile.title, strengths: profile.strengths, growthAreas: profile.growthAreas },
    plan: { done: [] },
  }
}

export function isValidAssessment(a: unknown): a is Assessment {
  if (!a || typeof a !== 'object') return false
  const x = a as Assessment
  if (typeof x.id !== 'string' || typeof x.completedAt !== 'string' || isNaN(Date.parse(x.completedAt))) return false
  if (!x.scores || typeof x.scores !== 'object') return false
  for (const d of DIMENSION_ORDER) {
    const v = x.scores[d]
    if (typeof v !== 'number' || v < 0 || v > 100 || !Number.isFinite(v)) return false
  }
  return true
}

/** Normaliza una evaluación importada (rellena campos opcionales). */
export function normalizeAssessment(a: Assessment): Assessment {
  const profile = buildProfile(a.scores)
  return {
    id: a.id,
    questionnaireVersion: a.questionnaireVersion ?? QUESTIONNAIRE_VERSION,
    startedAt: a.startedAt ?? a.completedAt,
    completedAt: a.completedAt,
    answers: a.answers ?? {},
    scores: a.scores,
    summary: { profileTitle: profile.title, strengths: profile.strengths, growthAreas: profile.growthAreas },
    plan: { done: Array.isArray(a.plan?.done) ? a.plan.done.filter((k) => typeof k === 'string') : [] },
  }
}

// ---------- Seguimiento: check-ins, diario y mini-tests ----------
const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)
const isDim = (s: unknown) => typeof s === 'string' && (DIMENSION_ORDER as string[]).includes(s)
const likertOrNull = (v: unknown) => (isLikert(v) ? v : null)

export function normalizeCheckin(c: unknown): CheckIn | null {
  if (!c || typeof c !== 'object') return null
  const x = c as CheckIn
  if (!isDate(x.date)) return null
  return {
    date: x.date,
    mood: likertOrNull(x.mood),
    energy: likertOrNull(x.energy),
    focus: isDim(x.focus) ? x.focus : null,
    challengeDone: x.challengeDone === true,
    note: typeof x.note === 'string' ? x.note.slice(0, 1000) : '',
    updatedAt: typeof x.updatedAt === 'string' ? x.updatedAt : new Date().toISOString(),
  }
}

export function normalizeJournal(j: unknown): JournalEntry | null {
  if (!j || typeof j !== 'object') return null
  const x = j as JournalEntry
  if (typeof x.id !== 'string' || !isDim(x.dimension) || typeof x.text !== 'string' || isNaN(Date.parse(x.createdAt))) return null
  return {
    id: x.id,
    createdAt: x.createdAt,
    updatedAt: typeof x.updatedAt === 'string' ? x.updatedAt : x.createdAt,
    dimension: x.dimension,
    prompt: typeof x.prompt === 'string' ? x.prompt : '',
    text: x.text.slice(0, 5000),
  }
}

export function normalizePulse(p: unknown): Pulse | null {
  if (!p || typeof p !== 'object') return null
  const x = p as Pulse
  if (typeof x.id !== 'string' || !isDim(x.dimension) || isNaN(Date.parse(x.completedAt))) return null
  if (typeof x.score !== 'number' || x.score < 0 || x.score > 100) return null
  return { id: x.id, dimension: x.dimension, completedAt: x.completedAt, answers: x.answers ?? {}, score: x.score }
}

const byDate = (a: CheckIn, b: CheckIn) => a.date.localeCompare(b.date)
const byCreated = (a: JournalEntry, b: JournalEntry) => b.createdAt.localeCompare(a.createdAt)
const byCompleted = (a: Pulse, b: Pulse) => a.completedAt.localeCompare(b.completedAt)
export const sortCheckins = (l: CheckIn[]) => [...l].sort(byDate)
export const sortJournal = (l: JournalEntry[]) => [...l].sort(byCreated)
export const sortPulses = (l: Pulse[]) => [...l].sort(byCompleted)

function readList<T>(key: string, norm: (x: unknown) => T | null): T[] {
  const l = read<unknown[]>(key)
  return Array.isArray(l) ? l.map(norm).filter((x): x is T => x !== null) : []
}
export const loadCheckins = () => sortCheckins(readList(KEYS.checkins, normalizeCheckin))
export const saveCheckins = (l: CheckIn[]) => write(KEYS.checkins, l)
export const loadJournal = () => sortJournal(readList(KEYS.journal, normalizeJournal))
export const saveJournal = (l: JournalEntry[]) => write(KEYS.journal, l)
export const loadPulses = () => sortPulses(readList(KEYS.pulses, normalizePulse))
export const savePulses = (l: Pulse[]) => write(KEYS.pulses, l)

/** ¿Hay datos de invitado en este dispositivo? (para ofrecer pasarlos a la cuenta). */
export function hasLocalData() {
  return loadHistory().length + loadCheckins().length + loadJournal().length + loadPulses().length > 0
}

// ---------- Export / import ----------
export interface ExportBundle {
  app: 'personalidad-360'
  exportVersion: 1
  exportedAt: string
  settings?: Settings
  assessments: Assessment[]
  checkins?: CheckIn[]
  journal?: JournalEntry[]
  pulses?: Pulse[]
}

export function buildExport(
  assessments: Assessment[],
  settings?: Settings,
  extra?: { checkins?: CheckIn[]; journal?: JournalEntry[]; pulses?: Pulse[] },
): ExportBundle {
  return { app: 'personalidad-360', exportVersion: 1, exportedAt: new Date().toISOString(), settings, assessments, ...extra }
}

export interface ImportResult {
  assessments: Assessment[]
  settings?: Partial<Settings>
  checkins: CheckIn[]
  journal: JournalEntry[]
  pulses: Pulse[]
}

export function parseImport(text: string): ImportResult {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('El archivo no es un JSON válido.')
  }
  const bundle = data as Partial<ExportBundle>
  if (!bundle || bundle.app !== 'personalidad-360' || !Array.isArray(bundle.assessments))
    throw new Error('El archivo no parece una exportación de Personalidad 360.')
  const valid = bundle.assessments.filter(isValidAssessment).map(normalizeAssessment)
  if (valid.length === 0 && bundle.assessments.length > 0) throw new Error('El archivo no contiene evaluaciones válidas.')
  const list = <T,>(l: unknown, n: (x: unknown) => T | null) => (Array.isArray(l) ? l.map(n).filter((x): x is T => x !== null) : [])
  return {
    assessments: valid,
    settings: bundle.settings,
    checkins: list(bundle.checkins, normalizeCheckin),
    journal: list(bundle.journal, normalizeJournal),
    pulses: list(bundle.pulses, normalizePulse),
  }
}

interface HostDownloads {
  save(req: { filename: string; data: Blob | string }): Promise<{ status: string }>
}
type HostWindow = Window & { claude?: { use?: (name: string) => Promise<unknown> } }

/** Resultado de una descarga: guardada, rechazada por la persona o imposible en esta vista. */
export type DownloadResult = 'saved' | 'declined'

export class DownloadError extends Error {}

/**
 * Descarga un archivo generado en el navegador. Si la app se abre dentro de
 * claude.ai, usa el servicio de descargas de la plataforma (que pide
 * confirmación); en cualquier otro sitio, usa un enlace de descarga normal.
 */
export async function downloadFile(filename: string, content: string | Blob, mime = 'application/json'): Promise<DownloadResult> {
  const blob = typeof content === 'string' ? new Blob([content], { type: mime }) : content
  const host = (window as HostWindow).claude
  if (typeof host?.use === 'function') {
    const dl = (await host.use('downloads')) as HostDownloads | null
    if (!dl) throw new DownloadError('Las descargas no están disponibles en esta vista. Abre la app en el navegador de un ordenador.')
    try {
      await dl.save({ filename, data: blob })
      return 'saved'
    } catch (e) {
      const code = (e as { code?: string })?.code
      if (code === 'declined') return 'declined'
      if (code === 'rate_limited') throw new DownloadError('Ya hay una descarga pendiente de confirmar. Inténtalo de nuevo en unos segundos.')
      if (code === 'host_unavailable') throw new DownloadError('Esta app de Claude no puede guardar archivos. Ábrela en un navegador para descargar.')
      throw new DownloadError('No se ha podido descargar el archivo.')
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return 'saved'
}

export function resetAll() {
  for (const k of Object.values(KEYS)) localStorage.removeItem(k)
}

/** Borra los datos de invitado de este dispositivo (no los ajustes). */
export function clearLocalData() {
  for (const k of [KEYS.history, KEYS.draft, KEYS.checkins, KEYS.journal, KEYS.pulses]) localStorage.removeItem(k)
}
