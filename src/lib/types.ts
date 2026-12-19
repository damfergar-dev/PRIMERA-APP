export type DimensionId =
  | 'disciplina'
  | 'constancia'
  | 'inteligenciaEmocional'
  | 'sociabilidad'
  | 'confianza'
  | 'ambicion'
  | 'creatividad'
  | 'resiliencia'
  | 'organizacion'
  | 'apertura'

/** Valor de respuesta en la escala Likert: 1 (Totalmente en desacuerdo) … 5 (Totalmente de acuerdo). */
export type LikertValue = 1 | 2 | 3 | 4 | 5

export type Answers = Record<string, LikertValue>

export interface Question {
  id: string
  dimension: DimensionId
  text: string
  /** Si es true, la pregunta puntúa en sentido inverso (valor = 6 − respuesta). */
  reversed: boolean
}

export type LevelId = 'bajo' | 'medioBajo' | 'medio' | 'medioAlto' | 'alto'

export type Scores = Record<DimensionId, number>

export interface PlanProgress {
  /** Claves de acciones semanales marcadas como completadas. */
  done: string[]
}

export interface Assessment {
  id: string
  /** Versión del cuestionario con la que se respondió. */
  questionnaireVersion: number
  startedAt: string
  completedAt: string
  answers: Answers
  scores: Scores
  summary: {
    profileTitle: string
    strengths: DimensionId[]
    growthAreas: DimensionId[]
  }
  plan: PlanProgress
}

export interface Draft {
  id: string
  startedAt: string
  updatedAt: string
  answers: Answers
  currentIndex: number
}

export type ThemePreference = 'light' | 'dark' | 'system'

export interface Settings {
  name: string
  theme: ThemePreference
  /** Reduce animaciones y transiciones. */
  reduceMotion: boolean
  /** Avanza automáticamente a la siguiente pregunta al responder. */
  autoAdvance: boolean
  /** Muestra la dimensión evaluada durante el cuestionario. */
  showDimensionInTest: boolean
  /** Muestra las puntuaciones numéricas además de los niveles descriptivos. */
  showNumericScores: boolean
}

/** Registro diario breve (check-in). Una entrada por día local (YYYY-MM-DD). */
export interface CheckIn {
  date: string
  /** Estado de ánimo 1–5 (null si solo se marcó el reto). */
  mood: LikertValue | null
  /** Energía 1–5. */
  energy: LikertValue | null
  /** Dimensión en la que se ha trabajado hoy. */
  focus: DimensionId | null
  /** Si se completó el reto del día. */
  challengeDone: boolean
  note: string
  updatedAt: string
}

/** Entrada del diario de reflexión. */
export interface JournalEntry {
  id: string
  createdAt: string
  updatedAt: string
  dimension: DimensionId
  prompt: string
  text: string
}

/** Mini-test de seguimiento de una sola dimensión (sus 5 preguntas). */
export interface Pulse {
  id: string
  dimension: DimensionId
  completedAt: string
  answers: Answers
  score: number
}

export interface AppData {
  settings: Settings
  history: Assessment[]
  draft: Draft | null
  checkins: CheckIn[]
  journal: JournalEntry[]
  pulses: Pulse[]
}

export interface AuthUser {
  uid: string
  email: string | null
  displayName: string | null
  providers: string[]
  emailVerified: boolean
  createdAt: string | null
}
