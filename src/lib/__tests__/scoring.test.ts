import { describe, expect, it } from 'vitest'
import { DIMENSION_ORDER, QUESTIONS } from '../../data/questions'
import { DIMENSIONS } from '../../data/dimensions'
import { buildProfile, computeScores, growthAreas, IncompleteAnswersError, itemValue, levelFor, normalize, scoreDimension, topStrengths } from '../scoring'
import { buildPlan } from '../plan'
import type { Answers, LikertValue } from '../types'

const fill = (fn: (q: (typeof QUESTIONS)[number]) => LikertValue): Answers => Object.fromEntries(QUESTIONS.map((q) => [q.id, fn(q)]))

describe('banco de preguntas', () => {
  it('tiene 50 preguntas, 5 por dimensión, ids únicos y al menos un ítem inverso por dimensión', () => {
    expect(QUESTIONS).toHaveLength(50)
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(50)
    for (const d of DIMENSION_ORDER) {
      const items = QUESTIONS.filter((q) => q.dimension === d)
      expect(items).toHaveLength(5)
      expect(items.some((q) => q.reversed)).toBe(true)
      expect(items.some((q) => !q.reversed)).toBe(true)
    }
  })
  it('nunca presenta dos preguntas seguidas de la misma dimensión', () => {
    for (let i = 1; i < QUESTIONS.length; i++) expect(QUESTIONS[i].dimension).not.toBe(QUESTIONS[i - 1].dimension)
  })
  it('cada dimensión tiene textos para los cinco niveles', () => {
    for (const d of DIMENSION_ORDER) for (const l of ['bajo', 'medioBajo', 'medio', 'medioAlto', 'alto'] as const) {
      expect(DIMENSIONS[d].levels[l].meaning.length).toBeGreaterThan(20)
      expect(DIMENSIONS[d].levels[l].example.length).toBeGreaterThan(20)
    }
  })
})

describe('fórmula', () => {
  it('invierte los ítems inversos (6 - r)', () => {
    expect([1, 2, 3, 4, 5].map((r) => itemValue({ reversed: true }, r as LikertValue))).toEqual([5, 4, 3, 2, 1])
    expect([1, 2, 3, 4, 5].map((r) => itemValue({ reversed: false }, r as LikertValue))).toEqual([1, 2, 3, 4, 5])
  })
  it('normaliza la media 1–5 a 0–100', () => {
    expect(normalize(1)).toBe(0)
    expect(normalize(3)).toBe(50)
    expect(normalize(5)).toBe(100)
    expect(normalize(4)).toBe(75)
  })
  it('puntuación máxima: acuerdo total en directos y desacuerdo total en inversos → 100 en todas', () => {
    const s = computeScores(fill((q) => (q.reversed ? 1 : 5)))
    for (const d of DIMENSION_ORDER) expect(s[d]).toBe(100)
  })
  it('puntuación mínima → 0 en todas', () => {
    const s = computeScores(fill((q) => (q.reversed ? 5 : 1)))
    for (const d of DIMENSION_ORDER) expect(s[d]).toBe(0)
  })
  it('todo neutral → 50', () => {
    const s = computeScores(fill(() => 3))
    for (const d of DIMENSION_ORDER) expect(s[d]).toBe(50)
  })
  it('responder "5" a todo NO da 100: los inversos restan', () => {
    const s = computeScores(fill(() => 5))
    for (const d of DIMENSION_ORDER) {
      const rev = QUESTIONS.filter((q) => q.dimension === d && q.reversed).length
      const mean = (5 * (5 - rev) + 1 * rev) / 5
      expect(s[d]).toBe(Math.round(((mean - 1) / 4) * 100))
      expect(s[d]).toBeLessThan(100)
    }
  })
  it('ejemplo documentado: 4, 2(inv), 5, 3(inv), 4 → 75', () => {
    const qs = [
      { id: 'a', dimension: 'disciplina' as const, text: '', reversed: false },
      { id: 'b', dimension: 'disciplina' as const, text: '', reversed: true },
      { id: 'c', dimension: 'disciplina' as const, text: '', reversed: false },
      { id: 'd', dimension: 'disciplina' as const, text: '', reversed: true },
      { id: 'e', dimension: 'disciplina' as const, text: '', reversed: false },
    ]
    expect(scoreDimension('disciplina', { a: 4, b: 2, c: 5, d: 3, e: 4 }, qs)).toBe(75)
  })
  it('las dimensiones son independientes: cambiar una no afecta a las demás', () => {
    const base = fill(() => 3)
    const changed = { ...base }
    for (const q of QUESTIONS.filter((q) => q.dimension === 'creatividad')) changed[q.id] = q.reversed ? 1 : 5
    const a = computeScores(base)
    const b = computeScores(changed)
    expect(b.creatividad).toBe(100)
    for (const d of DIMENSION_ORDER.filter((d) => d !== 'creatividad')) expect(b[d]).toBe(a[d])
  })
  it('lanza un error si faltan respuestas', () => {
    const a = fill(() => 3)
    delete a[QUESTIONS[7].id]
    expect(() => computeScores(a)).toThrow(IncompleteAnswersError)
  })
})

describe('niveles, ranking y plan', () => {
  it('asigna niveles por tramos', () => {
    expect(levelFor(0).label).toBe('Bajo')
    expect(levelFor(19).label).toBe('Bajo')
    expect(levelFor(20).label).toBe('Medio-bajo')
    expect(levelFor(50).label).toBe('Medio')
    expect(levelFor(60).label).toBe('Medio-alto')
    expect(levelFor(80).label).toBe('Alto')
    expect(levelFor(100).label).toBe('Alto')
  })
  it('fortalezas = 5 más altas, áreas = 3 más bajas, a partir de las puntuaciones reales', () => {
    const scores = { disciplina: 90, constancia: 10, inteligenciaEmocional: 70, sociabilidad: 20, confianza: 80, ambicion: 55, creatividad: 65, resiliencia: 30, organizacion: 85, apertura: 60 }
    expect(topStrengths(scores)).toEqual(['disciplina', 'organizacion', 'confianza', 'inteligenciaEmocional', 'creatividad'])
    expect(growthAreas(scores)).toEqual(['constancia', 'sociabilidad', 'resiliencia'])
    const plan = buildPlan(scores)
    expect(plan.strengths).toEqual(['disciplina', 'organizacion', 'confianza'])
    expect(plan.growth).toEqual(['constancia', 'sociabilidad', 'resiliencia'])
    expect(plan.recommendations).toHaveLength(5)
    expect(plan.goals.map((g) => g.dimension)).toEqual(plan.growth)
    expect(plan.weeks).toHaveLength(4)
    const p = buildProfile(scores)
    expect(p.title).toBe('Perfil orientado a la acción y el método')
    expect(p.spread).toBe(80)
  })
  it('perfil equilibrado cuando la diferencia es menor de 15', () => {
    const scores = Object.fromEntries(DIMENSION_ORDER.map((d, i) => [d, 50 + (i % 3) * 5])) as never
    expect(buildProfile(scores).title).toBe('Perfil equilibrado')
  })
})
