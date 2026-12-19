import type { DimensionId } from '../lib/types'

/** Preguntas de reflexión para el diario, tres por dimensión. */
export const JOURNAL_PROMPTS: Record<DimensionId, string[]> = {
  disciplina: [
    '¿Qué tarea has pospuesto esta semana y qué te ayudó (o te habría ayudado) a ponerte con ella?',
    '¿En qué momento del día te resulta más fácil concentrarte? ¿Cómo podrías proteger ese momento?',
    'Describe una ocasión reciente en la que cumpliste algo aunque no te apetecía. ¿Cómo te sentiste después?',
  ],
  constancia: [
    '¿Qué objetivo has mantenido durante más tiempo en tu vida? ¿Qué lo hizo posible?',
    '¿Qué te hace abandonar un proyecto cuando pierde la novedad? ¿Cómo podrías anticiparte?',
    'Si mantienes tu objetivo principal tres meses más, ¿qué habrá cambiado?',
  ],
  inteligenciaEmocional: [
    '¿Cuál ha sido la emoción más intensa de tu semana? ¿Qué la provocó y cómo respondiste?',
    'Piensa en alguien con quien tuviste una conversación difícil. ¿Cómo crees que lo vivió esa persona?',
    '¿Qué señales te avisan de que estás perdiendo la calma? ¿Qué te ayuda a recuperarla?',
  ],
  sociabilidad: [
    '¿Con quién te gustaría retomar el contacto y qué te lo impide?',
    '¿Qué tipo de encuentros con otras personas te dan energía y cuáles te la quitan?',
    'Describe una conversación de esta semana que te haya aportado algo.',
  ],
  confianza: [
    'Escribe tres cosas que hiciste bien esta semana, por pequeñas que sean.',
    '¿En qué situación callaste tu opinión? ¿Qué habrías dicho?',
    'Recuerda un reto que superaste. ¿Qué capacidades tuyas lo hicieron posible?',
  ],
  ambicion: [
    '¿Qué te gustaría haber conseguido dentro de un año? ¿Qué primer paso podrías dar esta semana?',
    '¿Qué meta te parece hoy demasiado grande? ¿Cómo sería una versión un poco más alcanzable?',
    '¿Qué persona te inspira y qué podrías aprender de su camino?',
  ],
  creatividad: [
    '¿Qué problema de tu semana podría resolverse de una forma distinta a la habitual?',
    '¿Cuándo fue la última vez que creaste algo solo por el gusto de hacerlo?',
    'Anota tres ideas que se te hayan ocurrido estos días, aunque parezcan poco prácticas.',
  ],
  resiliencia: [
    '¿Qué contratiempo has vivido recientemente? ¿Qué dependía de ti y qué no?',
    '¿Qué has aprendido de algo que no salió como esperabas?',
    '¿Qué personas, hábitos o lugares te ayudan a recuperarte cuando las cosas van mal?',
  ],
  organizacion: [
    '¿Qué se te olvidó o se te acumuló esta semana? ¿Qué sistema sencillo lo habría evitado?',
    'Si planificaras la próxima semana ahora, ¿cuáles serían tus tres prioridades?',
    '¿Qué espacio (físico o digital) te gustaría ordenar y cómo empezarías?',
  ],
  apertura: [
    '¿Qué has hecho por primera vez recientemente? ¿Cómo te sentiste antes y después?',
    '¿Sobre qué tema has escuchado una opinión distinta a la tuya? ¿Qué entendiste de ella?',
    '¿Qué experiencia nueva te gustaría probar este mes?',
  ],
}
