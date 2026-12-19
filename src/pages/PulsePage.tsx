import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { DIMENSIONS } from '../data/dimensions'
import { DIMENSION_ORDER, LIKERT_OPTIONS, QUESTIONS } from '../data/questions'
import { Button, Card, LevelBadge, ScoreBar } from '../components/ui'
import { DimensionIcon } from '../components/DimensionIcon'
import { useToast } from '../components/Toast'
import { navigate } from '../lib/router'
import { useStore } from '../lib/store'
import { uid } from '../lib/storage'
import { levelFor, scoreDimension } from '../lib/scoring'
import { signed } from '../lib/format'
import type { Answers, DimensionId, LikertValue, Pulse } from '../lib/types'

/** Mini-test de seguimiento: las 5 preguntas de una dimensión. /seguimiento o /seguimiento/DIM */
export default function PulsePage({ dim }: { dim?: string }) {
  const valid = DIMENSION_ORDER.includes(dim as DimensionId) ? (dim as DimensionId) : null
  return valid ? <PulseTest key={valid} dimension={valid} /> : <PulseChooser />
}

function PulseChooser() {
  const { history, pulses } = useStore()
  const last = history[history.length - 1]
  return (
    <div className="mx-auto max-w-3xl pt-8 sm:pt-12">
      <button onClick={() => navigate('/progreso')} className="inline-flex items-center gap-1.5 rounded-lg text-sm text-ink-3 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> Mi progreso
      </button>
      <p className="mt-4 text-xs font-semibold tracking-[0.08em] text-accent uppercase">Seguimiento rápido</p>
      <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-ink">Elige una dimensión</h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-2">
        Responde de nuevo las cinco preguntas de una sola dimensión para ver cómo va entre test y test. La puntuación se calcula igual que en el test completo.
      </p>
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {DIMENSION_ORDER.map((d) => {
          const lastPulse = [...pulses].reverse().find((p) => p.dimension === d)
          return (
            <button key={d} onClick={() => navigate(`/seguimiento/${d}`)} className="group text-left">
              <Card className="flex items-center gap-3 p-4 transition-colors group-hover:border-line-strong">
                <DimensionIcon id={d} tile />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">{DIMENSIONS[d].name}</p>
                  <p className="text-xs text-ink-3">
                    {last ? `Test: ${last.scores[d]}` : 'Sin test completo'}
                    {lastPulse ? ` · último mini-test: ${lastPulse.score}` : ''}
                  </p>
                </div>
                <ArrowRight className="size-4 text-ink-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Card>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function PulseTest({ dimension }: { dimension: DimensionId }) {
  const store = useStore()
  const toast = useToast()
  const items = QUESTIONS.filter((q) => q.dimension === dimension)
  const [answers, setAnswers] = useState<Answers>({})
  const [result, setResult] = useState<Pulse | null>(null)
  const last = store.history[store.history.length - 1]
  const prevPulse = [...store.pulses].reverse().find((p) => p.dimension === dimension)
  const complete = items.every((q) => answers[q.id])
  const c = DIMENSIONS[dimension]

  const finish = () => {
    if (!complete) return
    const score = scoreDimension(dimension, answers)
    const p: Pulse = { id: uid(), dimension, completedAt: new Date().toISOString(), answers, score }
    store.addPulse(p)
    setResult(p)
    toast.show('Mini-test guardado.')
  }

  if (result) {
    const ref = prevPulse ?? null
    const refScore = ref ? ref.score : last?.scores[dimension]
    const delta = refScore !== undefined ? result.score - refScore : null
    const lvl = levelFor(result.score)
    return (
      <div className="mx-auto max-w-2xl pt-8 sm:pt-12">
        <Card className="anim-pop p-6 text-center sm:p-10">
          <DimensionIcon id={dimension} tile />
          <p className="mt-4 text-xs font-semibold tracking-[0.08em] text-accent uppercase">Resultado del mini-test</p>
          <h1 className="mt-1 text-2xl font-semibold text-ink">{c.name}</h1>
          <p className="tabular mt-4 text-6xl font-semibold tracking-tight text-ink">{result.score}</p>
          <div className="mt-2 flex justify-center">
            <LevelBadge score={result.score} />
          </div>
          <div className="mx-auto mt-6 max-w-sm">
            <ScoreBar score={result.score} />
          </div>
          {delta !== null && (
            <p className="mt-5 text-sm text-ink-2">
              {signed(delta)} puntos respecto a tu {ref ? 'mini-test anterior' : 'último test completo'} ({refScore}).{' '}
              {Math.abs(delta) < 10 ? 'Una diferencia pequeña, dentro de la variación habitual al responder.' : delta > 0 ? 'Un cambio notable al alza.' : 'Un cambio notable a la baja; puede depender del momento.'}
            </p>
          )}
          <p className="mx-auto mt-4 max-w-md text-left text-sm leading-relaxed text-ink-2">{c.levels[lvl.id].meaning}</p>
          <div className="mt-8 flex flex-col justify-center gap-2 sm:flex-row">
            <Button variant="secondary" onClick={() => navigate('/seguimiento')}>
              Otra dimensión
            </Button>
            <Button onClick={() => navigate('/', { force: true })}>Volver al inicio</Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl pt-8 sm:pt-12">
      <button onClick={() => navigate('/seguimiento')} className="inline-flex items-center gap-1.5 rounded-lg text-sm text-ink-3 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> Elegir otra dimensión
      </button>
      <div className="mt-4 flex items-center gap-3">
        <DimensionIcon id={dimension} tile />
        <div>
          <p className="text-xs font-semibold tracking-[0.08em] text-accent uppercase">Mini-test · 5 preguntas</p>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">{c.name}</h1>
        </div>
      </div>
      <p className="mt-3 text-sm text-ink-2">Responde según cómo te has comportado en las últimas semanas.</p>
      <div className="mt-6 space-y-4">
        {items.map((q, i) => (
          <Card key={q.id} className="p-5 sm:p-6">
            <p id={`pq-${q.id}`} className="text-[15px] leading-snug font-medium text-ink">
              <span className="tabular mr-2 text-ink-3">{i + 1}.</span>
              {q.text}
            </p>
            <div role="radiogroup" aria-labelledby={`pq-${q.id}`} className="mt-4 grid grid-cols-5 gap-1.5">
              {LIKERT_OPTIONS.map((o) => {
                const sel = answers[q.id] === o.value
                return (
                  <button
                    key={o.value}
                    role="radio"
                    aria-checked={sel}
                    aria-label={o.label}
                    title={o.label}
                    onClick={() => setAnswers((a) => ({ ...a, [q.id]: o.value as LikertValue }))}
                    className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 text-[10px] leading-tight whitespace-pre-line transition-all sm:text-[11px] ${
                      sel ? 'border-accent bg-accent-soft font-semibold text-ink ring-1 ring-accent' : 'border-line text-ink-3 hover:bg-surface-2'
                    }`}
                  >
                    {sel && <Check className="size-3 text-accent" strokeWidth={3} aria-hidden />}
                    {o.short}
                  </button>
                )
              })}
            </div>
          </Card>
        ))}
      </div>
      <div className="mt-6 flex items-center justify-between gap-3">
        <span className="tabular text-sm text-ink-3">{items.filter((q) => answers[q.id]).length} de 5 respondidas</span>
        <Button onClick={finish} disabled={!complete}>
          Ver resultado
        </Button>
      </div>
    </div>
  )
}
