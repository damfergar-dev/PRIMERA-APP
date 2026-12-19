/**
 * SISTEMA DE PUNTUACIÓN — Personalidad 360
 *
 * Para cada dimensión d con ítems i = 1…n (n = 5):
 *
 *   1. Respuesta r_i ∈ {1, 2, 3, 4, 5}
 *        1 = Totalmente en desacuerdo … 5 = Totalmente de acuerdo
 *   2. Valor corregido v_i:
 *        v_i = r_i          si el ítem es directo
 *        v_i = 6 − r_i      si el ítem es inverso (1↔5, 2↔4, 3↔3)
 *   3. Media de la dimensión:   m_d = (Σ v_i) / n          → m_d ∈ [1, 5]
 *   4. Normalización 0–100:     S_d = (m_d − 1) / 4 × 100  → S_d ∈ [0, 100]
 *   5. Se redondea al entero más cercano.
 *
 * Con 5 ítems por dimensión, S_d solo puede tomar múltiplos de 5 (0, 5, 10 … 100).
 * Cada dimensión se calcula únicamente con sus propios ítems: no se combinan
 * puntuaciones de dimensiones distintas ni se calcula una «nota global».
 */
import { DIMENSION_ORDER, QUESTIONS } from '../data/questions'
import { AREAS, DIMENSIONS, LEVELS } from '../data/dimensions'
import type { Answers, DimensionId, LevelId, LikertValue, Question, Scores } from './types'

export function isLikert(v: unknown): v is LikertValue {
  return v === 1 || v === 2 || v === 3 || v === 4 || v === 5
}

/** Paso 2: aplica la inversión si corresponde. */
export function itemValue(question: Pick<Question, 'reversed'>, response: LikertValue): number {
  return question.reversed ? 6 - response : response
}

/** Paso 4: convierte una media 1–5 a la escala 0–100. */
export function normalize(mean: number): number {
  return ((mean - 1) / 4) * 100
}

export function unansweredQuestions(answers: Answers, questions: Question[] = QUESTIONS): Question[] {
  return questions.filter((q) => !isLikert(answers[q.id]))
}

export class IncompleteAnswersError extends Error {
  missing: string[]
  constructor(missing: string[]) {
    super(`Faltan ${missing.length} respuestas`)
    this.missing = missing
  }
}

/** Calcula la puntuación 0–100 de una dimensión. Lanza error si falta alguna respuesta. */
export function scoreDimension(dimension: DimensionId, answers: Answers, questions: Question[] = QUESTIONS): number {
  const items = questions.filter((q) => q.dimension === dimension)
  if (items.length === 0) throw new Error(`Dimensión sin preguntas: ${dimension}`)
  const missing = items.filter((q) => !isLikert(answers[q.id])).map((q) => q.id)
  if (missing.length) throw new IncompleteAnswersError(missing)
  const sum = items.reduce((acc, q) => acc + itemValue(q, answers[q.id]), 0)
  const mean = sum / items.length
  return Math.round(normalize(mean))
}

export function computeScores(answers: Answers, questions: Question[] = QUESTIONS): Scores {
  const missing = unansweredQuestions(answers, questions)
  if (missing.length) throw new IncompleteAnswersError(missing.map((q) => q.id))
  const scores = {} as Scores
  for (const d of DIMENSION_ORDER) scores[d] = scoreDimension(d, answers, questions)
  return scores
}

export function levelFor(score: number): { id: LevelId; label: string } {
  const s = Math.max(0, Math.min(100, Math.round(score)))
  const lvl = LEVELS.find((l) => s >= l.min && s <= l.max) ?? LEVELS[2]
  return { id: lvl.id, label: lvl.label }
}

/** Dimensiones ordenadas de mayor a menor puntuación (empates: orden fijo del cuestionario). */
export function rankDimensions(scores: Scores): DimensionId[] {
  return [...DIMENSION_ORDER].sort((a, b) => scores[b] - scores[a] || DIMENSION_ORDER.indexOf(a) - DIMENSION_ORDER.indexOf(b))
}

export function topStrengths(scores: Scores, n = 5): DimensionId[] {
  return rankDimensions(scores).slice(0, n)
}

/** Las n dimensiones con menor puntuación, de menor a mayor. */
export function growthAreas(scores: Scores, n = 3): DimensionId[] {
  return rankDimensions(scores).slice(-n).reverse()
}

export interface ProfileSummary {
  title: string
  description: string
  trends: string[]
  strengths: DimensionId[]
  growthAreas: DimensionId[]
  spread: number
  balanced: boolean
}

const joinEs = (items: string[]) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`

/**
 * Construye el perfil descriptivo a partir de las puntuaciones reales.
 * Todo el texto se deriva de: el orden de las dimensiones, sus niveles y la
 * distancia entre la más alta y la más baja. No hay contenido aleatorio.
 */
export function buildProfile(scores: Scores): ProfileSummary {
  const ranked = rankDimensions(scores)
  const top = ranked[0]
  const bottom = ranked[ranked.length - 1]
  const spread = scores[top] - scores[bottom]
  const balanced = spread < 15
  const strengths = topStrengths(scores)
  const growth = growthAreas(scores)

  // Área predominante entre las tres dimensiones más altas (mayoría simple).
  const top3 = ranked.slice(0, 3)
  const areaCount = new Map<string, number>()
  for (const d of top3) areaCount.set(DIMENSIONS[d].area, (areaCount.get(DIMENSIONS[d].area) ?? 0) + 1)
  const [mainArea, mainCount] = [...areaCount.entries()].sort((a, b) => b[1] - a[1])[0]
  const area = AREAS[mainArea as keyof typeof AREAS]

  let title: string
  if (balanced) title = 'Perfil equilibrado'
  else if (mainCount >= 2) title = area.profileTitle
  else title = 'Perfil versátil'

  const name = (d: DimensionId) => DIMENSIONS[d].name.toLowerCase()
  const parts: string[] = []
  if (balanced) {
    parts.push(
      `Tus puntuaciones son bastante homogéneas: entre la más alta (${DIMENSIONS[top].name}, ${scores[top]}) y la más baja (${DIMENSIONS[bottom].name}, ${scores[bottom]}) hay solo ${spread} puntos. Ninguna dimensión se separa claramente del resto.`,
    )
  } else {
    parts.push(`Tus respuestas dibujan un perfil en el que destacan ${joinEs(top3.map(name))}.`)
    parts.push(`Según tus respuestas, ${DIMENSIONS[top3[0]].highPhrase}, y también ${DIMENSIONS[top3[1]].highPhrase}.`)
    const bLevel = levelFor(scores[bottom]).id
    if (bLevel === 'alto' || bLevel === 'medioAlto') {
      parts.push(
        `Incluso tus dimensiones menos destacadas se sitúan en niveles ${levelFor(scores[bottom]).label.toLowerCase()} o superiores, así que conviene leerlas como matices más que como carencias.`,
      )
    } else {
      parts.push(`En el otro extremo, ${DIMENSIONS[bottom].lowPhrase}, un terreno con margen para crecer si te interesa.`)
    }
  }
  parts.push('Este resultado es una fotografía de cómo te describes hoy; puede cambiar con el tiempo y con el contexto.')

  const highCount = ranked.filter((d) => scores[d] >= 60).length
  const lowCount = ranked.filter((d) => scores[d] < 40).length
  const trends: string[] = []
  trends.push(`${highCount} de 10 dimensiones se sitúan en nivel medio-alto o alto.`)
  if (lowCount > 0) trends.push(`${lowCount} ${lowCount === 1 ? 'dimensión se sitúa' : 'dimensiones se sitúan'} por debajo de 40, con margen de desarrollo.`)
  trends.push(
    `La distancia entre tu dimensión más alta (${DIMENSIONS[top].name}) y la más baja (${DIMENSIONS[bottom].name}) es de ${spread} puntos: ${
      spread < 15 ? 'un perfil homogéneo' : spread <= 35 ? 'contrastes moderados' : 'contrastes marcados'
    }.`,
  )
  if (!balanced && mainCount >= 2) trends.push(`En conjunto, ${area.profileLead}.`)

  return { title, description: parts.join(' '), trends, strengths, growthAreas: growth, spread, balanced }
}
