/**
 * Persistencia local (localStorage). Ningún dato sale del dispositivo.
 */
import { QUESTIONS, QUESTIONNAIRE_VERSION, DIMENSION_ORDER } from '../data/questions'
import { buildProfile, computeScores, isLikert } from './scoring'
import type { Answers, Assessment, Draft, Settings } from './types'

const KEYS = {
  settings: 'p360:settings',
  history: 'p360:history',
  draft: 'p360:draft',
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

// ---------- Export / import ----------
export interface ExportBundle {
  app: 'personalidad-360'
  exportVersion: 1
  exportedAt: string
  settings?: Settings
  assessments: Assessment[]
}

export function buildExport(assessments: Assessment[], settings?: Settings): ExportBundle {
  return { app: 'personalidad-360', exportVersion: 1, exportedAt: new Date().toISOString(), settings, assessments }
}

export function parseImport(text: string): { assessments: Assessment[]; settings?: Partial<Settings> } {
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
  return { assessments: valid, settings: bundle.settings }
}

export function downloadFile(filename: string, content: string | Blob, mime = 'application/json') {
  const blob = typeof content === 'string' ? new Blob([content], { type: mime }) : content
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function resetAll() {
  for (const k of Object.values(KEYS)) localStorage.removeItem(k)
}
