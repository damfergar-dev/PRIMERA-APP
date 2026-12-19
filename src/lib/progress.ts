/**
 * Lógica de seguimiento continuo: rachas, semana del plan, reto del día,
 * reflexión semanal, recordatorio para repetir el test, hitos y observaciones.
 * Todo se deriva de los datos registrados por la persona; nada es aleatorio.
 */
import { DIMENSIONS } from '../data/dimensions'
import { JOURNAL_PROMPTS } from '../data/prompts'
import { buildPlan } from './plan'
import type { AppData, Assessment, CheckIn, DimensionId } from './types'

export const RETEST_DAYS = 30
const DAY = 86_400_000

/** Fecha local en formato YYYY-MM-DD. */
export function localDate(d: Date = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseLocalDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(s: string, n: number): string {
  const d = parseLocalDate(s)
  d.setDate(d.getDate() + n)
  return localDate(d)
}

export const daysBetween = (fromIso: string, to: Date = new Date()) => Math.floor((to.getTime() - new Date(fromIso).getTime()) / DAY)

function dayOfYear(s: string) {
  const d = parseLocalDate(s)
  return Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 1).getTime()) / DAY)
}

/** Número de semana ISO (para rotar la pregunta de reflexión). */
export function isoWeek(s: string): { year: number; week: number } {
  const d = parseLocalDate(s)
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const dayNum = t.getUTCDay() || 7
  t.setUTCDate(t.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1))
  return { year: t.getUTCFullYear(), week: Math.ceil(((t.getTime() - yearStart.getTime()) / DAY + 1) / 7) }
}

// ---------------------------------------------------------------------------
// Rachas
// ---------------------------------------------------------------------------
/** Días consecutivos con check-in. La racha sigue viva si el último fue ayer. */
export function currentStreak(checkins: CheckIn[], today = localDate()): number {
  const days = new Set(checkins.map((c) => c.date))
  let cursor = days.has(today) ? today : addDays(today, -1)
  let n = 0
  while (days.has(cursor)) {
    n++
    cursor = addDays(cursor, -1)
  }
  return n
}

export function longestStreak(checkins: CheckIn[]): number {
  const dates = [...new Set(checkins.map((c) => c.date))].sort()
  let best = 0
  let run = 0
  for (let i = 0; i < dates.length; i++) {
    run = i > 0 && addDays(dates[i - 1], 1) === dates[i] ? run + 1 : 1
    best = Math.max(best, run)
  }
  return best
}

// ---------------------------------------------------------------------------
// Plan vivo
// ---------------------------------------------------------------------------
export interface PlanStatus {
  week: number // 1–4
  finished: boolean // han pasado más de 4 semanas
  daysIn: number
  focus: DimensionId // dimensión en la que centrarse esta semana
  focusKind: 'mejora' | 'fortaleza'
  done: number
  total: number
}

export function planStatus(a: Assessment, now = new Date()): PlanStatus {
  const plan = buildPlan(a.scores)
  const daysIn = Math.max(0, daysBetween(a.completedAt, now))
  const week = Math.min(4, Math.floor(daysIn / 7) + 1)
  const focus = week <= 3 ? plan.growth[week - 1] : plan.strengths[0]
  const total = plan.weeks.reduce((n, w) => n + w.actions.length, 0)
  const done = plan.weeks.reduce((n, w) => n + w.actions.filter((x) => a.plan.done.includes(x.key)).length, 0)
  return { week, finished: daysIn >= 28, daysIn, focus, focusKind: week <= 3 ? 'mejora' : 'fortaleza', done, total }
}

/** Reto del día: una acción concreta de la dimensión en foco, que rota cada día. */
export function dailyChallenge(a: Assessment, date = localDate()): { dimension: DimensionId; text: string } {
  const { focus, focusKind } = planStatus(a, parseLocalDate(date))
  const c = DIMENSIONS[focus]
  const pool = focusKind === 'mejora' ? [...c.plan.weekly, ...c.growth.recommendations, ...c.growth.routine] : [...c.strength.leverage, ...c.plan.weekly]
  return { dimension: focus, text: pool[dayOfYear(date) % pool.length] }
}

/** Pregunta de reflexión de la semana, ligada a la dimensión en foco. */
export function weeklyPrompt(a: Assessment | undefined, date = localDate()): { dimension: DimensionId; prompt: string } {
  const dim: DimensionId = a ? planStatus(a, parseLocalDate(date)).focus : 'inteligenciaEmocional'
  const prompts = JOURNAL_PROMPTS[dim]
  return { dimension: dim, prompt: prompts[isoWeek(date).week % prompts.length] }
}

export function retestStatus(last: Assessment | undefined, now = new Date()) {
  if (!last) return { due: false, daysLeft: 0, daysSince: 0 }
  const since = daysBetween(last.completedAt, now)
  return { due: since >= RETEST_DAYS, daysLeft: Math.max(0, RETEST_DAYS - since), daysSince: since }
}

// ---------------------------------------------------------------------------
// Hitos
// ---------------------------------------------------------------------------
export interface Milestone {
  id: string
  title: string
  description: string
  earned: boolean
  progress: number // 0–1
}

export function milestones(data: Pick<AppData, 'history' | 'checkins' | 'journal' | 'pulses'>): Milestone[] {
  const best = longestStreak(data.checkins)
  const last = data.history[data.history.length - 1]
  const plan = last ? planStatus(last) : null
  const m = (id: string, title: string, description: string, value: number, goal: number): Milestone => ({
    id,
    title,
    description,
    earned: value >= goal,
    progress: Math.min(1, goal ? value / goal : 0),
  })
  return [
    m('first-test', 'Primer paso', 'Completa tu primera evaluación.', data.history.length, 1),
    m('first-checkin', 'Primer check-in', 'Registra cómo estás un día.', data.checkins.length, 1),
    m('streak-3', 'Tres días seguidos', 'Haz check-in tres días consecutivos.', best, 3),
    m('streak-7', 'Una semana completa', 'Mantén una racha de 7 días.', best, 7),
    m('journal-3', 'Reflexión', 'Escribe tres entradas en tu diario.', data.journal.length, 3),
    m('pulse-1', 'Seguimiento', 'Haz un mini-test de una dimensión.', data.pulses.length, 1),
    m('plan-half', 'Plan en marcha', 'Completa la mitad de las acciones de tu plan.', plan ? plan.done : 0, plan ? Math.ceil(plan.total / 2) : 7),
    m('second-test', 'Evolución', 'Repite el test para ver tu evolución.', data.history.length, 2),
    m('streak-30', 'Hábito consolidado', 'Mantén una racha de 30 días.', best, 30),
  ]
}

// ---------------------------------------------------------------------------
// Observaciones a partir de los check-ins (solo descriptivas)
// ---------------------------------------------------------------------------
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length

export function checkinInsights(checkins: CheckIn[], today = localDate()): string[] {
  const out: string[] = []
  const last30 = checkins.filter((c) => c.date > addDays(today, -30))
  const withMood = last30.filter((c) => c.mood !== null)
  if (withMood.length >= 5) {
    const recent = withMood.slice(-7)
    const prev = withMood.slice(-14, -7)
    if (prev.length >= 3) {
      const diff = mean(recent.map((c) => c.mood!)) - mean(prev.map((c) => c.mood!))
      if (Math.abs(diff) >= 0.5)
        out.push(`Tu estado de ánimo medio de los últimos registros es ${diff > 0 ? 'más alto' : 'más bajo'} que en los anteriores (${diff > 0 ? '+' : ''}${diff.toFixed(1)} en una escala de 1 a 5).`)
      else out.push('Tu estado de ánimo se mantiene bastante estable en tus últimos registros.')
    }
  }
  const withEnergy = last30.filter((c) => c.energy !== null)
  const doneDays = withEnergy.filter((c) => c.challengeDone)
  const notDone = withEnergy.filter((c) => !c.challengeDone)
  if (doneDays.length >= 4 && notDone.length >= 4) {
    const a = mean(doneDays.map((c) => c.energy!))
    const b = mean(notDone.map((c) => c.energy!))
    if (Math.abs(a - b) >= 0.5)
      out.push(
        `Los días en que completaste el reto registraste una energía media de ${a.toFixed(1)}, frente a ${b.toFixed(1)} el resto de días. Es una coincidencia en tus datos, no necesariamente una relación de causa.`,
      )
  }
  const focusCount = new Map<DimensionId, number>()
  last30.forEach((c) => c.focus && focusCount.set(c.focus, (focusCount.get(c.focus) ?? 0) + 1))
  const top = [...focusCount.entries()].sort((x, y) => y[1] - x[1])[0]
  if (top && top[1] >= 3) out.push(`En el último mes, la dimensión que más has trabajado es ${DIMENSIONS[top[0]].name.toLowerCase()} (${top[1]} días).`)
  return out
}
