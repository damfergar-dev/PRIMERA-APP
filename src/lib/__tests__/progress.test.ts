import { describe, expect, it } from 'vitest'
import { addDays, currentStreak, dailyChallenge, longestStreak, milestones, planStatus, retestStatus } from '../progress'
import type { Assessment, CheckIn } from '../types'

const ci = (date: string, extra: Partial<CheckIn> = {}): CheckIn => ({ date, mood: 3, energy: 3, focus: null, challengeDone: false, note: '', updatedAt: '', ...extra })
const scores = { disciplina: 90, constancia: 10, inteligenciaEmocional: 70, sociabilidad: 20, confianza: 80, ambicion: 55, creatividad: 65, resiliencia: 30, organizacion: 85, apertura: 60 }
const assessment = (completedAt: string): Assessment => ({
  id: 'a',
  questionnaireVersion: 1,
  startedAt: completedAt,
  completedAt,
  answers: {},
  scores,
  summary: { profileTitle: '', strengths: [], growthAreas: [] },
  plan: { done: [] },
})

describe('rachas', () => {
  it('cuenta días consecutivos hasta hoy o ayer', () => {
    const today = '2026-12-19'
    expect(currentStreak([ci('2026-12-17'), ci('2026-12-18'), ci('2026-12-19')], today)).toBe(3)
    expect(currentStreak([ci('2026-12-17'), ci('2026-12-18')], today)).toBe(2) // sigue viva si fue ayer
    expect(currentStreak([ci('2026-12-16'), ci('2026-12-17')], today)).toBe(0)
    expect(currentStreak([], today)).toBe(0)
  })
  it('mejor racha', () => {
    expect(longestStreak([ci('2026-01-01'), ci('2026-01-02'), ci('2026-01-04'), ci('2026-01-05'), ci('2026-01-06')])).toBe(3)
  })
  it('suma días cruzando meses y años', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
})

describe('plan vivo', () => {
  it('la semana y el foco avanzan con el tiempo, empezando por el área más baja', () => {
    const a = assessment('2026-12-01T10:00:00.000Z')
    expect(planStatus(a, new Date('2026-12-03T10:00:00Z'))).toMatchObject({ week: 1, focus: 'constancia', focusKind: 'mejora' })
    expect(planStatus(a, new Date('2026-12-09T10:00:00Z'))).toMatchObject({ week: 2, focus: 'sociabilidad' })
    expect(planStatus(a, new Date('2026-12-16T10:00:00Z'))).toMatchObject({ week: 3, focus: 'resiliencia' })
    expect(planStatus(a, new Date('2026-12-23T10:00:00Z'))).toMatchObject({ week: 4, focus: 'disciplina', focusKind: 'fortaleza' })
    expect(planStatus(a, new Date('2027-01-15T10:00:00Z')).finished).toBe(true)
  })
  it('el reto del día es determinista y pertenece a la dimensión en foco', () => {
    const a = assessment('2026-12-01T10:00:00.000Z')
    const c1 = dailyChallenge(a, '2026-12-03')
    expect(dailyChallenge(a, '2026-12-03')).toEqual(c1)
    expect(c1.dimension).toBe('constancia')
    expect(dailyChallenge(a, '2026-12-04').text).not.toBe(c1.text)
  })
  it('recomienda repetir el test a los 30 días', () => {
    const a = assessment('2026-11-01T10:00:00.000Z')
    expect(retestStatus(a, new Date('2026-11-20T10:00:00Z'))).toMatchObject({ due: false, daysLeft: 11 })
    expect(retestStatus(a, new Date('2026-12-02T10:00:00Z')).due).toBe(true)
  })
})

describe('hitos', () => {
  it('se calculan a partir de los datos', () => {
    const ms = milestones({ history: [assessment('2026-12-01T10:00:00.000Z')], checkins: [ci('2026-12-01'), ci('2026-12-02'), ci('2026-12-03')], journal: [], pulses: [] })
    const by = Object.fromEntries(ms.map((m) => [m.id, m]))
    expect(by['first-test'].earned).toBe(true)
    expect(by['streak-3'].earned).toBe(true)
    expect(by['streak-7'].earned).toBe(false)
    expect(by['streak-7'].progress).toBeCloseTo(3 / 7)
    expect(by['second-test'].earned).toBe(false)
  })
})
