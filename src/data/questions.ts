import type { DimensionId, Question } from '../lib/types'

export const QUESTIONNAIRE_VERSION = 1

/**
 * Banco de preguntas: 5 ítems por dimensión (50 en total).
 * `reversed: true` indica ítems de puntuación inversa: estar de acuerdo con ellos
 * indica una puntuación MÁS BAJA en la dimensión.
 */
const BANK: Record<DimensionId, Array<[text: string, reversed: boolean]>> = {
  disciplina: [
    ['Cuando me comprometo con una tarea, la termino aunque no me apetezca.', false],
    ['Suelo posponer las tareas importantes hasta el último momento.', true],
    ['Mantengo mis hábitos (ejercicio, estudio, descanso) incluso los días en que tengo poca energía.', false],
    ['Me cuesta resistirme a las distracciones cuando tengo trabajo pendiente.', true],
    ['Cumplo los horarios que me marco sin necesidad de que nadie me supervise.', false],
  ],
  constancia: [
    ['Mantengo el interés en proyectos largos aunque los resultados tarden en llegar.', false],
    ['Con frecuencia abandono lo que empiezo cuando deja de ser novedoso.', true],
    ['Si un objetivo me importa, sigo trabajando en él durante meses.', false],
    ['Cambio a menudo de objetivo antes de completar el anterior.', true],
    ['Retomo mis rutinas con rapidez después de una interrupción (un viaje, unas vacaciones, una enfermedad).', false],
  ],
  inteligenciaEmocional: [
    ['Suelo identificar con precisión qué emoción estoy sintiendo.', false],
    ['Noto cuándo alguien está incómodo aunque no lo diga.', false],
    ['Cuando me enfado, digo o hago cosas de las que luego me arrepiento.', true],
    ['Sé qué hacer para calmarme cuando algo me altera.', false],
    ['Me resulta difícil entender por qué otras personas reaccionan como lo hacen.', true],
  ],
  sociabilidad: [
    ['Disfruto conociendo a gente nueva.', false],
    ['En reuniones con muchas personas prefiero mantenerme al margen.', true],
    ['Me resulta fácil iniciar una conversación con alguien a quien no conozco.', false],
    ['Propongo planes con amigos, familia o compañeros por iniciativa propia.', false],
    ['Prefiero hacer la mayoría de mis actividades a solas.', true],
  ],
  confianza: [
    ['Confío en mi capacidad para resolver los problemas que se me presentan.', false],
    ['Dudo de mis opiniones en cuanto otras personas no están de acuerdo conmigo.', true],
    ['Defiendo mi punto de vista con serenidad, aunque sea minoritario.', false],
    ['Con frecuencia siento que los demás son más capaces que yo.', true],
    ['Cuando afronto un reto nuevo, confío en que podré aprender lo que necesite.', false],
  ],
  ambicion: [
    ['Me marco objetivos que suponen un desafío para mí.', false],
    ['Me conformo con hacer lo justo para cumplir.', true],
    ['Pienso con frecuencia en cómo progresar en mi vida profesional o personal.', false],
    ['Me motiva superar mis propios resultados anteriores.', false],
    ['Rara vez me planteo metas más allá de lo que ya tengo.', true],
  ],
  creatividad: [
    ['Se me ocurren ideas originales con facilidad.', false],
    ['Ante un problema, busco soluciones distintas a las habituales.', false],
    ['Me cuesta imaginar alternativas cuando la forma habitual de hacer algo no funciona.', true],
    ['Disfruto creando cosas propias: textos, diseños, proyectos, recetas…', false],
    ['Prefiero seguir instrucciones detalladas antes que inventar mi propia forma de hacer las cosas.', true],
  ],
  resiliencia: [
    ['Me recupero con relativa rapidez después de un contratiempo.', false],
    ['Los fracasos me siguen afectando durante mucho tiempo.', true],
    ['En las situaciones difíciles soy capaz de ver qué puedo aprender de ellas.', false],
    ['Bajo presión mantengo la capacidad de pensar con claridad.', false],
    ['Cuando algo sale mal, tiendo a pensar que todo va a ir a peor.', true],
  ],
  organizacion: [
    ['Planifico mi semana con antelación.', false],
    ['Sé dónde están mis documentos y objetos importantes.', false],
    ['Mi espacio de trabajo suele estar desordenado.', true],
    ['Uso listas, agendas o aplicaciones para gestionar mis tareas.', false],
    ['Se me olvidan citas o fechas límite.', true],
  ],
  apertura: [
    ['Me atrae probar actividades que nunca he hecho.', false],
    ['Me interesa conocer culturas, ideas y puntos de vista distintos a los míos.', false],
    ['Prefiero mantener mis rutinas antes que probar algo nuevo.', true],
    ['Cambio de opinión cuando encuentro argumentos convincentes.', false],
    ['Las situaciones desconocidas me generan más rechazo que curiosidad.', true],
  ],
}

export const DIMENSION_ORDER: DimensionId[] = [
  'disciplina',
  'constancia',
  'inteligenciaEmocional',
  'sociabilidad',
  'confianza',
  'ambicion',
  'creatividad',
  'resiliencia',
  'organizacion',
  'apertura',
]

const PREFIX: Record<DimensionId, string> = {
  disciplina: 'DIS',
  constancia: 'CON',
  inteligenciaEmocional: 'IEM',
  sociabilidad: 'SOC',
  confianza: 'CPE',
  ambicion: 'AMB',
  creatividad: 'CRE',
  resiliencia: 'RES',
  organizacion: 'ORG',
  apertura: 'APE',
}

/**
 * Orden de presentación intercalado: ronda 1 de cada dimensión, luego ronda 2…
 * Así nunca aparecen dos preguntas seguidas de la misma dimensión.
 */
export const QUESTIONS: Question[] = (() => {
  const out: Question[] = []
  for (let round = 0; round < 5; round++) {
    for (const dim of DIMENSION_ORDER) {
      const [text, reversed] = BANK[dim][round]
      out.push({ id: `${PREFIX[dim]}-${round + 1}`, dimension: dim, text, reversed })
    }
  }
  return out
})()

export const QUESTION_BY_ID: Record<string, Question> = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]))

export const LIKERT_OPTIONS = [
  { value: 1, label: 'Totalmente en desacuerdo', short: 'Totalmente\nen desacuerdo' },
  { value: 2, label: 'En desacuerdo', short: 'En\ndesacuerdo' },
  { value: 3, label: 'Ni de acuerdo ni en desacuerdo', short: 'Neutral' },
  { value: 4, label: 'De acuerdo', short: 'De\nacuerdo' },
  { value: 5, label: 'Totalmente de acuerdo', short: 'Totalmente\nde acuerdo' },
] as const

/** Minutos estimados (≈ 12 s por pregunta, redondeado). */
export const ESTIMATED_MINUTES = '8–10'
