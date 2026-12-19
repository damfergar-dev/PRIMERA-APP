import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, CloudOff, Grid3x3, Keyboard, Loader2, X } from 'lucide-react'
import { DIMENSIONS } from '../data/dimensions'
import { LIKERT_OPTIONS, QUESTIONS } from '../data/questions'
import { Button, Card } from '../components/ui'
import { DimensionIcon } from '../components/DimensionIcon'
import { useConfirm } from '../components/ConfirmDialog'
import { useToast } from '../components/Toast'
import { navigate, setNavigationGuard } from '../lib/router'
import { useStore } from '../lib/store'
import { createAssessment, newDraft } from '../lib/storage'
import { unansweredQuestions } from '../lib/scoring'
import type { Draft, LikertValue } from '../lib/types'

type SaveState = 'saved' | 'pending' | 'error'
const TOTAL = QUESTIONS.length

export default function TestPage() {
  const store = useStore()
  const { settings } = store
  const confirm = useConfirm()
  const toast = useToast()

  const [draft, setDraft] = useState<Draft>(() => store.draft ?? newDraft())
  const [dir, setDir] = useState<'next' | 'prev'>('next')
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const [showMap, setShowMap] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [attemptedFinish, setAttemptedFinish] = useState(false)

  const draftRef = useRef(draft)
  draftRef.current = draft
  const timer = useRef<number | null>(null)
  const advanceTimer = useRef<number | null>(null)
  const finished = useRef(false)

  const index = draft.currentIndex
  const q = QUESTIONS[index]
  const answer = draft.answers[q.id]
  const answeredCount = Object.keys(draft.answers).length
  const missing = useMemo(() => unansweredQuestions(draft.answers), [draft.answers])
  const allAnswered = missing.length === 0
  const isLast = index === TOTAL - 1

  // ---------- Guardado automático ----------
  const flush = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
    if (finished.current) return true
    const ok = store.persistDraft({ ...draftRef.current, updatedAt: new Date().toISOString() })
    setSaveState(ok ? 'saved' : 'error')
    return ok
  }, [store])

  const flushRef = useRef(flush)
  flushRef.current = flush

  const scheduleSave = useCallback(() => {
    setSaveState('pending')
    if (timer.current) clearTimeout(timer.current)
    timer.current = window.setTimeout(() => flushRef.current(), 450)
  }, [])

  // Crear el borrador si no existía
  useEffect(() => {
    if (!store.draft) store.persistDraft(draftRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Confirmación al abandonar: pestaña/navegador
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      const hadPending = timer.current !== null
      const ok = flushRef.current()
      if (hadPending || !ok) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload)
      flushRef.current()
      if (advanceTimer.current) clearTimeout(advanceTimer.current)
    }
  }, [])

  // Confirmación al abandonar: navegación dentro de la app
  useEffect(() => {
    setNavigationGuard(async () => {
      if (finished.current || Object.keys(draftRef.current.answers).length === 0) {
        flushRef.current()
        return true
      }
      const pending = timer.current !== null
      const saved = flushRef.current()
      return confirm({
        title: '¿Salir del cuestionario?',
        message: saved ? (
          <>
            {pending ? 'Hemos guardado tus últimas respuestas. ' : 'Tus respuestas están guardadas. '}
            Has respondido {Object.keys(draftRef.current.answers).length} de {TOTAL} preguntas y podrás continuar exactamente donde lo dejas.
          </>
        ) : (
          'No se han podido guardar tus últimas respuestas en este navegador. Si sales ahora podrías perderlas.'
        ),
        confirmLabel: saved ? 'Salir y continuar más tarde' : 'Salir de todos modos',
        cancelLabel: 'Seguir respondiendo',
        tone: saved ? 'default' : 'danger',
      })
    })
    return () => setNavigationGuard(null)
  }, [confirm])

  // ---------- Acciones ----------
  const goTo = useCallback(
    (i: number) => {
      const target = Math.max(0, Math.min(TOTAL - 1, i))
      if (target === draftRef.current.currentIndex) return
      setDir(target > draftRef.current.currentIndex ? 'next' : 'prev')
      setDraft((d) => ({ ...d, currentIndex: target }))
      scheduleSave()
    },
    [scheduleSave],
  )

  const choose = useCallback(
    (value: LikertValue) => {
      const current = draftRef.current
      const qid = QUESTIONS[current.currentIndex].id
      setDraft({ ...current, answers: { ...current.answers, [qid]: value } })
      scheduleSave()
      if (advanceTimer.current) clearTimeout(advanceTimer.current)
      if (settings.autoAdvance && current.currentIndex < TOTAL - 1) {
        const from = current.currentIndex
        advanceTimer.current = window.setTimeout(() => {
          if (draftRef.current.currentIndex === from) goTo(from + 1)
        }, 320)
      }
    },
    [settings.autoAdvance, scheduleSave, goTo],
  )

  const finish = async () => {
    setAttemptedFinish(true)
    if (!allAnswered) {
      toast.show(`Faltan ${missing.length} ${missing.length === 1 ? 'respuesta' : 'respuestas'} para poder ver tus resultados.`, 'error')
      return
    }
    setFinishing(true)
    try {
      const assessment = createAssessment(draftRef.current)
      if (!(await store.addAssessment(assessment))) {
        setFinishing(false)
        return
      }
      finished.current = true
      if (timer.current) clearTimeout(timer.current)
      store.discardDraft()
      setNavigationGuard(null)
      toast.show('Evaluación completada y guardada en tu historial.')
      navigate(`/resultados/${assessment.id}`, { force: true })
    } catch {
      setFinishing(false)
      toast.show('No se han podido calcular los resultados. Revisa que todas las preguntas estén respondidas.', 'error')
    }
  }

  // Teclado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || document.querySelector('[role="alertdialog"]')) return
      if (['1', '2', '3', '4', '5'].includes(e.key)) {
        e.preventDefault()
        choose(Number(e.key) as LikertValue)
      } else if (e.key === 'ArrowRight' && answer && !isLast) {
        goTo(index + 1)
      } else if (e.key === 'ArrowLeft' && index > 0) {
        goTo(index - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [choose, goTo, index, answer, isLast])

  const dim = DIMENSIONS[q.dimension]
  const progress = (answeredCount / TOTAL) * 100

  return (
    <div className="mx-auto max-w-2xl pt-6 sm:pt-10">
      {/* Cabecera del test */}
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-ink-2 hover:bg-surface hover:text-ink"
        >
          <X className="size-4" aria-hidden /> Salir
        </button>
        <SaveIndicator state={saveState} onRetry={flush} />
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-baseline justify-between text-sm">
          <span className="font-medium text-ink">
            Pregunta <span className="tabular">{index + 1}</span> <span className="text-ink-3">de {TOTAL}</span>
          </span>
          <span className="tabular text-ink-3">
            {answeredCount} respondidas · {Math.round(progress)}%
          </span>
        </div>
        <div
          className="h-1.5 overflow-hidden rounded-full bg-track"
          role="progressbar"
          aria-label="Progreso del cuestionario"
          aria-valuemin={0}
          aria-valuemax={TOTAL}
          aria-valuenow={answeredCount}
        >
          <div className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Pregunta */}
      <div key={index} className={dir === 'next' ? 'anim-next' : 'anim-prev'}>
        <Card className="mt-6 p-6 sm:p-10">
          {settings.showDimensionInTest && (
            <span className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent-soft-ink">
              <DimensionIcon id={q.dimension} className="size-3.5" /> {dim.name}
            </span>
          )}
          <h1 id="question-text" className="mt-5 text-[22px] leading-snug font-semibold tracking-tight text-ink sm:text-[26px]">
            {q.text}
          </h1>
          <p className="mt-2 text-sm text-ink-3">Responde según cómo te comportas habitualmente, no cómo te gustaría ser.</p>

          <div role="radiogroup" aria-labelledby="question-text" className="mt-7 grid gap-2">
            {LIKERT_OPTIONS.map((o) => {
              const selected = answer === o.value
              return (
                <button
                  key={o.value}
                  role="radio"
                  aria-checked={selected}
                  onClick={() => choose(o.value)}
                  className={`group flex items-center gap-4 rounded-xl border px-4 py-3.5 text-left text-[15px] transition-all duration-150 ${
                    selected
                      ? 'border-accent bg-accent-soft text-ink ring-1 ring-accent'
                      : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:bg-surface-2 hover:text-ink'
                  }`}
                >
                  <span
                    className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      selected ? 'border-accent bg-accent' : 'border-line-strong'
                    }`}
                    aria-hidden
                  >
                    {selected && <Check className="size-3 text-accent-ink" strokeWidth={3} />}
                  </span>
                  <span className="flex-1 font-medium">{o.label}</span>
                  <kbd className="hidden rounded-md border border-line px-1.5 text-[11px] text-ink-3 sm:inline">{o.value}</kbd>
                </button>
              )
            })}
          </div>
        </Card>
      </div>

      {/* Navegación */}
      <div className="mt-5 flex items-center justify-between gap-3">
        <Button variant="secondary" onClick={() => goTo(index - 1)} disabled={index === 0} icon={<ArrowLeft className="size-4" />}>
          Anterior
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setShowMap((s) => !s)} aria-expanded={showMap} icon={<Grid3x3 className="size-4" />}>
          <span className="hidden sm:inline">{showMap ? 'Ocultar' : 'Ver'} todas</span>
        </Button>
        {isLast ? (
          <Button onClick={finish} loading={finishing} disabled={!allAnswered} icon={<CheckCircle2 className="size-4" />}>
            Ver resultados
          </Button>
        ) : (
          <Button onClick={() => goTo(index + 1)} disabled={!answer}>
            Siguiente <ArrowRight className="size-4" />
          </Button>
        )}
      </div>

      {/* Validación al final */}
      {(isLast || attemptedFinish) && !allAnswered && (
        <div className="anim-fade-in mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm" role="alert">
          <span className="flex items-center gap-2 text-ink">
            <AlertCircle className="size-4 text-danger" aria-hidden />
            Faltan {missing.length} {missing.length === 1 ? 'pregunta' : 'preguntas'} por responder para poder finalizar.
          </span>
          <Button size="sm" variant="secondary" onClick={() => goTo(QUESTIONS.indexOf(missing[0]))}>
            Ir a la pregunta {QUESTIONS.indexOf(missing[0]) + 1}
          </Button>
        </div>
      )}
      {allAnswered && !isLast && (
        <div className="anim-fade-in mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/30 bg-success-soft px-4 py-3 text-sm">
          <span className="flex items-center gap-2 text-ink">
            <CheckCircle2 className="size-4 text-success" aria-hidden /> Has respondido todas las preguntas.
          </span>
          <Button size="sm" onClick={finish} loading={finishing}>
            Ver resultados
          </Button>
        </div>
      )}

      {/* Mapa de preguntas */}
      {showMap && (
        <Card className="anim-fade-up mt-5 p-5">
          <div className="mb-3 flex items-center justify-between text-xs text-ink-3">
            <span>Pulsa una pregunta para ir a ella y revisar o cambiar tu respuesta.</span>
          </div>
          <div className="grid grid-cols-10 gap-1.5">
            {QUESTIONS.map((qq, i) => {
              const done = draft.answers[qq.id] !== undefined
              const current = i === index
              return (
                <button
                  key={qq.id}
                  onClick={() => goTo(i)}
                  aria-label={`Pregunta ${i + 1}${done ? ', respondida' : ', sin responder'}`}
                  aria-current={current ? 'step' : undefined}
                  className={`tabular aspect-square rounded-lg text-[11px] font-medium transition-colors ${
                    current ? 'ring-2 ring-accent ring-offset-1 ring-offset-surface' : ''
                  } ${done ? 'bg-accent text-accent-ink' : attemptedFinish ? 'border border-danger/50 text-danger' : 'border border-line text-ink-3 hover:bg-surface-2'}`}
                >
                  {i + 1}
                </button>
              )
            })}
          </div>
          <div className="mt-4 flex gap-4 text-xs text-ink-3">
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded bg-accent" /> Respondida
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded border border-line-strong" /> Pendiente
            </span>
          </div>
        </Card>
      )}

      <p className="mt-8 hidden items-center justify-center gap-2 text-xs text-ink-3 sm:flex">
        <Keyboard className="size-3.5" aria-hidden /> Atajos: teclas 1–5 para responder · ← → para moverte
        {settings.autoAdvance ? ' · avance automático activado' : ''}
      </p>
    </div>
  )
}

function SaveIndicator({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  if (state === 'error')
    return (
      <button onClick={onRetry} className="inline-flex items-center gap-1.5 text-xs font-medium text-danger" aria-live="polite">
        <CloudOff className="size-3.5" aria-hidden /> No se ha podido guardar · Reintentar
      </button>
    )
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-ink-3" aria-live="polite">
      {state === 'pending' ? (
        <>
          <Loader2 className="size-3.5 animate-spin" aria-hidden /> Guardando…
        </>
      ) : (
        <>
          <Check className="size-3.5 text-success" aria-hidden /> Progreso guardado
        </>
      )}
    </span>
  )
}
