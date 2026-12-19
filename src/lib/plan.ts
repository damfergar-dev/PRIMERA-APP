import { DIMENSIONS } from '../data/dimensions'
import { growthAreas, levelFor, rankDimensions } from './scoring'
import type { DimensionId, Scores } from './types'

export interface DevelopmentPlan {
  strengths: DimensionId[]
  growth: DimensionId[]
  recommendations: Array<{ text: string; dimension: DimensionId; kind: 'mejora' | 'palanca' }>
  goals: Array<{ dimension: DimensionId; text: string }>
  weeks: Array<{ title: string; focus: DimensionId | null; actions: Array<{ key: string; text: string }> }>
}

/**
 * Plan de desarrollo derivado de las puntuaciones:
 *  - 3 fortalezas: las tres dimensiones con mayor puntuación.
 *  - 3 áreas: las tres con menor puntuación.
 *  - 5 recomendaciones: la primera recomendación de cada área (3) +
 *    2 «palancas» que conectan una fortaleza con un área a trabajar.
 *  - Objetivos: uno por área de desarrollo.
 *  - Acciones semanales: un plan de 4 semanas (una semana por área + integración).
 */
export function buildPlan(scores: Scores): DevelopmentPlan {
  const ranked = rankDimensions(scores)
  const strengths = ranked.slice(0, 3)
  const growth = growthAreas(scores, 3)

  const recommendations: DevelopmentPlan['recommendations'] = growth.map((d) => ({
    dimension: d,
    kind: 'mejora' as const,
    text: DIMENSIONS[d].growth.recommendations[0],
  }))
  for (let i = 0; i < 2; i++) {
    const s = strengths[i]
    const g = growth[i]
    recommendations.push({
      dimension: s,
      kind: 'palanca',
      text: `Apóyate en tu ${DIMENSIONS[s].name.toLowerCase()} para trabajar la ${DIMENSIONS[g].name.toLowerCase()}: ${DIMENSIONS[s].plan.lever}.`,
    })
  }

  const goals = growth.map((d) => ({ dimension: d, text: DIMENSIONS[d].plan.goal }))

  const weeks: DevelopmentPlan['weeks'] = growth.map((d, i) => ({
    title: `Semana ${i + 1} · ${DIMENSIONS[d].name}`,
    focus: d,
    actions: DIMENSIONS[d].plan.weekly.map((text, j) => ({ key: `w${i + 1}-${d}-${j}`, text })),
  }))
  weeks.push({
    title: 'Semana 4 · Integración',
    focus: null,
    actions: [
      { key: 'w4-repaso', text: 'Repasa las tres semanas anteriores y elige las dos acciones que mejor te han funcionado.' },
      { key: 'w4-mantener', text: 'Convierte esas dos acciones en hábitos fijos de tu agenda semanal.' },
      { key: 'w4-fortaleza', text: `Dedica un momento a usar conscientemente tu ${DIMENSIONS[strengths[0]].name.toLowerCase()}: ${DIMENSIONS[strengths[0]].strength.leverage[0].charAt(0).toLowerCase()}${DIMENSIONS[strengths[0]].strength.leverage[0].slice(1)}` },
      { key: 'w4-retest', text: 'Programa en tu calendario repetir el test dentro de 4 a 6 semanas para observar tu evolución.' },
    ],
  })

  return { strengths, growth, recommendations, goals, weeks }
}

/** Texto introductorio para fortalezas/áreas según el nivel real (evita afirmar «fortaleza» cuando todo es bajo). */
export function strengthsIntro(scores: Scores, ids: DimensionId[]): string {
  const lowest = Math.min(...ids.map((d) => scores[d]))
  if (lowest >= 60) return 'Estas son las dimensiones en las que obtienes tus puntuaciones más altas. Todas se sitúan en niveles medio-altos o altos.'
  return 'Estas son tus dimensiones relativamente más desarrolladas. Algunas no alcanzan niveles altos, pero son las que hoy destacan dentro de tu perfil y pueden servirte de apoyo.'
}

export function growthIntro(scores: Scores, ids: DimensionId[]): string {
  const highest = Math.max(...ids.map((d) => scores[d]))
  if (levelFor(highest).id === 'alto' || levelFor(highest).id === 'medioAlto')
    return 'Tus puntuaciones son elevadas incluso en estas dimensiones. Se muestran aquí solo porque son las relativamente menos destacadas: si quieres seguir creciendo, son un buen punto de partida.'
  return 'Son las dimensiones con más margen de desarrollo según tus respuestas. No son defectos: son terrenos donde pequeños cambios pueden notarse pronto.'
}
