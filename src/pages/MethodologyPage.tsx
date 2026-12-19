import { ArrowLeft } from 'lucide-react'
import { DIMENSIONS, LEVELS } from '../data/dimensions'
import { DIMENSION_ORDER, QUESTIONS } from '../data/questions'
import { Card, Disclaimer } from '../components/ui'
import { navigate } from '../lib/router'

export default function MethodologyPage() {
  const reversedCount = QUESTIONS.filter((q) => q.reversed).length
  return (
    <div className="mx-auto max-w-3xl pt-8 sm:pt-12">
      <button onClick={() => history.back()} className="inline-flex items-center gap-1.5 rounded-lg text-sm text-ink-3 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> Volver
      </button>
      <p className="mt-4 text-xs font-semibold tracking-[0.08em] text-accent uppercase">Transparencia</p>
      <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Metodología y privacidad</h1>

      <Card className="mt-8 p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-ink">El cuestionario</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-2">
          Personalidad 360 consta de {QUESTIONS.length} afirmaciones en primera persona, cinco por cada una de las {DIMENSION_ORDER.length} dimensiones.
          Se presentan intercaladas para que no aparezcan seguidas dos preguntas de la misma dimensión. {reversedCount} de ellas están formuladas en
          sentido inverso: estar de acuerdo indica una puntuación más baja en su dimensión. Esto reduce el efecto de responder «de acuerdo» por inercia.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-ink-2">Cada afirmación se responde en una escala de cinco puntos: Totalmente en desacuerdo (1), En desacuerdo (2), Ni de acuerdo ni en desacuerdo (3), De acuerdo (4) y Totalmente de acuerdo (5).</p>
      </Card>

      <Card className="mt-4 p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-ink">Cálculo de las puntuaciones</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink-2">
          <li>Cada respuesta se convierte en un valor de 1 a 5.</li>
          <li>
            En los ítems inversos se invierte el valor: <code className="rounded bg-surface-2 px-1.5 py-0.5 text-ink">valor = 6 − respuesta</code> (1↔5, 2↔4, 3 se mantiene).
          </li>
          <li>Se calcula la media de los cinco valores de la dimensión (entre 1 y 5).</li>
          <li>
            Se normaliza a una escala de 0 a 100: <code className="rounded bg-surface-2 px-1.5 py-0.5 text-ink">puntuación = (media − 1) ÷ 4 × 100</code>, redondeada al entero.
          </li>
        </ol>
        <p className="mt-3 text-sm leading-relaxed text-ink-2">
          Ejemplo: respuestas 4, 2 (inversa → 4), 5, 3 (inversa → 3) y 4 dan una media de 4,0 y una puntuación de 75. Cada dimensión se calcula solo con sus
          propias preguntas: no se combinan dimensiones ni se calcula una «nota global».
        </p>
        <h3 className="mt-6 text-sm font-semibold text-ink">Niveles descriptivos</h3>
        <div className="mt-2 grid grid-cols-5 gap-1.5 text-center text-xs">
          {LEVELS.map((l) => (
            <div key={l.id} className="rounded-lg bg-surface-2 px-1 py-2">
              <p className="font-medium text-ink">{l.label}</p>
              <p className="tabular mt-0.5 text-ink-3">
                {l.min}–{l.max}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm leading-relaxed text-ink-2">
          Las fortalezas son las cinco dimensiones con mayor puntuación y las áreas de desarrollo, las tres con menor puntuación (en caso de empate se usa
          el orden del cuestionario). Todos los textos del informe se seleccionan en función de estos datos; no hay contenido aleatorio.
        </p>
      </Card>

      <Card className="mt-4 p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-ink">Qué mide cada dimensión</h2>
        <dl className="mt-3 divide-y divide-line">
          {DIMENSION_ORDER.map((d) => (
            <div key={d} className="py-3">
              <dt className="text-sm font-medium text-ink">{DIMENSIONS[d].name}</dt>
              <dd className="mt-0.5 text-sm leading-relaxed text-ink-2">{DIMENSIONS[d].description}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card className="mt-4 p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-ink">Limitaciones</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-2">
          <li>Es un cuestionario breve de autoinforme: refleja cómo te describes, que puede no coincidir con cómo te ven los demás.</li>
          <li>No es un instrumento psicométrico validado clínicamente ni sustituye la evaluación de un profesional.</li>
          <li>Las puntuaciones pueden variar según el momento, el estado de ánimo o el contexto en que respondas.</li>
          <li>Diferencias de menos de 10 puntos entre evaluaciones no indican necesariamente un cambio real.</li>
        </ul>
        <div className="mt-4">
          <Disclaimer />
        </div>
      </Card>

      <Card className="mt-4 p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-ink">Privacidad</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-2">
          Puedes usar la app sin registrarte (modo invitado): entonces tus respuestas, resultados y seguimiento se guardan solo en el almacenamiento local
          de este navegador. Si creas una cuenta, se guardan en Google Firebase, asociados a tu cuenta, y las reglas de seguridad de la base de datos
          impiden que nadie más pueda leerlos o modificarlos. La aplicación no utiliza servicios de analítica ni publicidad y el informe PDF se genera en tu
          propio dispositivo. Puedes exportar, importar y eliminar tus datos (o tu cuenta completa) en cualquier momento desde{' '}
          <button onClick={() => navigate('/ajustes')} className="font-medium text-accent hover:underline">
            Ajustes
          </button>
          .
        </p>
      </Card>
    </div>
  )
}
