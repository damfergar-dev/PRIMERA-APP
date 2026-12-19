import { Activity, Flame, Gauge, Lightbulb, NotebookPen, PenLine, Sparkles, Trash2, Trophy } from 'lucide-react'
import { DIMENSIONS } from '../data/dimensions'
import { Button, Card, EmptyState, SectionTitle } from '../components/ui'
import { DimensionIcon } from '../components/DimensionIcon'
import { MoodEnergyChart } from '../components/Charts'
import { useConfirm } from '../components/ConfirmDialog'
import { useToast } from '../components/Toast'
import { navigate } from '../lib/router'
import { useStore } from '../lib/store'
import { addDays, checkinInsights, currentStreak, localDate, longestStreak, milestones, parseLocalDate } from '../lib/progress'
import { formatDate, formatShortDate } from '../lib/format'
import { levelFor } from '../lib/scoring'

const WEEKS = 16

function Heatmap() {
  const { checkins } = useStore()
  const today = localDate()
  const map = new Map(checkins.map((c) => [c.date, c]))
  // Empieza en lunes, WEEKS semanas atrás
  const t = parseLocalDate(today)
  const offset = (t.getDay() + 6) % 7
  const start = addDays(today, -offset - (WEEKS - 1) * 7)
  const cols = Array.from({ length: WEEKS }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)))
  const days = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
  return (
    <div>
      <div className="flex gap-1 overflow-x-auto pb-1">
        <div className="mr-1 grid grid-rows-7 gap-1 text-[10px] text-ink-3" aria-hidden>
          {days.map((d) => (
            <span key={d} className="flex h-3.5 items-center sm:h-4">
              {d}
            </span>
          ))}
        </div>
        {cols.map((col, i) => (
          <div key={i} className="grid grid-rows-7 gap-1">
            {col.map((date) => {
              const c = map.get(date)
              const future = date > today
              const label = `${parseLocalDate(date).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}: ${
                c ? (c.challengeDone ? 'check-in y reto completado' : 'check-in') : future ? '' : 'sin registro'
              }`
              return (
                <span
                  key={date}
                  title={future ? undefined : label}
                  aria-label={future ? undefined : label}
                  className={`size-3.5 rounded-[4px] sm:size-4 ${
                    future ? 'opacity-0' : c ? (c.challengeDone ? 'bg-accent' : 'bg-accent/45') : 'bg-track'
                  } ${date === today ? 'ring-1 ring-ink-3 ring-offset-1 ring-offset-surface' : ''}`}
                />
              )
            })}
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-ink-3">
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-[3px] bg-track" /> Sin registro
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-[3px] bg-accent/45" /> Check-in
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-[3px] bg-accent" /> Check-in y reto completado
        </span>
      </div>
    </div>
  )
}

export default function ProgressPage() {
  const store = useStore()
  const confirm = useConfirm()
  const toast = useToast()
  const { checkins, journal, pulses, history } = store
  const today = localDate()
  const streak = currentStreak(checkins, today)
  const best = longestStreak(checkins)
  const insights = checkinInsights(checkins, today)
  const ms = milestones({ history, checkins, journal, pulses })
  const recentNotes = [...checkins].reverse().filter((c) => c.note).slice(0, 5)

  if (history.length === 0 && checkins.length === 0)
    return (
      <div className="mx-auto max-w-xl pt-16">
        <EmptyState
          icon={<Activity className="size-5" />}
          title="Tu progreso empieza con el primer test"
          description="Haz el test para recibir tu plan personal. Después podrás registrar check-ins diarios, escribir en tu diario y hacer mini-tests de seguimiento."
          action={<Button onClick={() => navigate('/test')}>Hacer el test</Button>}
        />
      </div>
    )

  const removePulse = async (id: string) => {
    if (!(await confirm({ title: '¿Eliminar este mini-test?', message: 'Se eliminará de tu seguimiento.', confirmLabel: 'Eliminar', tone: 'danger' }))) return
    store.deletePulse(id)
    toast.show('Mini-test eliminado.')
  }

  return (
    <div className="pt-8 sm:pt-12">
      <div className="anim-fade-up flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.08em] text-accent uppercase">Seguimiento</p>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Mi progreso</h1>
          <p className="mt-2 text-sm text-ink-2">Tu día a día entre test y test: hábitos, estado de ánimo, reflexiones y mini-tests.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => navigate('/checkin')} icon={<Gauge className="size-4" />}>
            Check-in de hoy
          </Button>
          <Button variant="secondary" onClick={() => navigate('/diario/nuevo')} icon={<PenLine className="size-4" />}>
            Escribir
          </Button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Racha actual', streak, streak === 1 ? 'día' : 'días'],
          ['Mejor racha', best, best === 1 ? 'día' : 'días'],
          ['Check-ins', checkins.length, ''],
          ['Entradas de diario', journal.length, ''],
        ].map(([k, v, u]) => (
          <Card key={k as string} className="p-4 sm:p-5">
            <p className="flex items-center justify-between text-xs font-medium text-ink-3">
              {k}
              {k === 'Racha actual' && <Flame className="size-4" aria-hidden />}
            </p>
            <p className="mt-2 flex items-baseline gap-1.5">
              <span className="tabular text-3xl font-semibold tracking-tight text-ink">{v}</span>
              <span className="text-sm text-ink-3">{u}</span>
            </p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[auto_1fr]">
        <Card className="p-6">
          <h2 className="text-sm font-semibold text-ink">Constancia de las últimas {WEEKS} semanas</h2>
          <div className="mt-4">
            <Heatmap />
          </div>
        </Card>
        <Card className="p-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Lightbulb className="size-4 text-accent" aria-hidden /> Observaciones
          </h2>
          {insights.length ? (
            <ul className="mt-3 space-y-3">
              {insights.map((t) => (
                <li key={t} className="flex gap-2.5 text-sm leading-relaxed text-ink-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm leading-relaxed text-ink-3">
              Cuando tengas al menos una semana de check-ins, aquí aparecerán observaciones sobre tus propios datos (por ejemplo, cómo evoluciona tu estado de ánimo).
            </p>
          )}
          {recentNotes.length > 0 && (
            <>
              <h3 className="mt-6 text-xs font-semibold text-ink">Notas recientes</h3>
              <ul className="mt-2 space-y-2">
                {recentNotes.map((c) => (
                  <li key={c.date} className="rounded-lg bg-surface-2 px-3 py-2 text-[13px] text-ink-2">
                    <span className="mr-1.5 text-xs text-ink-3">{formatShortDate(parseLocalDate(c.date).toISOString())}</span>
                    {c.note}
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      <div className="mt-4">
        <Card className="p-6">
          <h2 className="text-sm font-semibold text-ink">Ánimo y energía · últimos 30 días</h2>
          {checkins.length === 0 ? (
            <p className="mt-6 rounded-xl bg-surface-2 p-6 text-center text-sm text-ink-3">Aún no hay check-ins.</p>
          ) : (
            <div className="mt-3">
              <MoodEnergyChart checkins={checkins} days={30} />
            </div>
          )}
        </Card>
      </div>

      {/* Diario */}
      <section className="mt-12" aria-labelledby="t-diario">
        <SectionTitle
          id="t-diario"
          eyebrow="Diario de reflexión"
          title="Tus reflexiones"
          action={
            <Button variant="secondary" size="sm" onClick={() => navigate('/diario/nuevo')} icon={<PenLine className="size-3.5" />}>
              Nueva entrada
            </Button>
          }
        />
        {journal.length === 0 ? (
          <Card className="p-6 text-sm text-ink-3">
            <NotebookPen className="mb-2 size-5 text-accent" aria-hidden />
            Cada semana te proponemos una pregunta relacionada con tu dimensión de enfoque. Escribir unas líneas ayuda a convertir los resultados en cambios reales.
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {journal.map((j) => (
              <button key={j.id} onClick={() => navigate(`/diario/${j.id}`)} className="group text-left">
                <Card className="h-full p-5 transition-colors group-hover:border-line-strong">
                  <div className="flex items-center justify-between gap-2 text-xs text-ink-3">
                    <span className="inline-flex items-center gap-1.5">
                      <DimensionIcon id={j.dimension} className="size-3.5 text-accent" /> {DIMENSIONS[j.dimension].name}
                    </span>
                    <span>{formatDate(j.createdAt)}</span>
                  </div>
                  <p className="mt-2 text-sm font-medium text-ink">{j.prompt}</p>
                  <p className="mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-ink-2">{j.text}</p>
                </Card>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Mini-tests */}
      <section className="mt-12" aria-labelledby="t-pulse">
        <SectionTitle
          id="t-pulse"
          eyebrow="Seguimiento rápido"
          title="Mini-tests por dimensión"
          description="Aparecen también en los gráficos de evolución del historial, junto a tus tests completos."
          action={
            <Button variant="secondary" size="sm" onClick={() => navigate('/seguimiento')} icon={<Sparkles className="size-3.5" />}>
              Nuevo mini-test
            </Button>
          }
        />
        {pulses.length === 0 ? (
          <Card className="p-6 text-sm text-ink-3">Todavía no has hecho ningún mini-test. Elige una dimensión y responde sus cinco preguntas en un minuto.</Card>
        ) : (
          <Card className="divide-y divide-line">
            {[...pulses].reverse().map((p) => (
              <div key={p.id} className="flex items-center gap-4 px-5 py-3.5">
                <DimensionIcon id={p.dimension} tile />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink">{DIMENSIONS[p.dimension].name}</p>
                  <p className="text-xs text-ink-3">{formatDate(p.completedAt)}</p>
                </div>
                <span className="tabular text-sm font-semibold text-ink">{p.score}</span>
                <span className="hidden text-xs text-ink-3 sm:inline">{levelFor(p.score).label}</span>
                <Button size="sm" variant="ghost" onClick={() => removePulse(p.id)} aria-label="Eliminar mini-test">
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ))}
          </Card>
        )}
      </section>

      {/* Hitos */}
      <section className="mt-12" aria-labelledby="t-hitos">
        <SectionTitle id="t-hitos" eyebrow="Hitos" title={`${ms.filter((m) => m.earned).length} de ${ms.length} conseguidos`} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ms.map((m) => (
            <Card key={m.id} className={`flex items-center gap-4 p-4 ${m.earned ? '' : 'shadow-none'}`}>
              <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${m.earned ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink-3'}`}>
                <Trophy className="size-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className={`text-sm font-medium ${m.earned ? 'text-ink' : 'text-ink-2'}`}>{m.title}</p>
                <p className="text-xs text-ink-3">{m.description}</p>
                {!m.earned && (
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-track">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${m.progress * 100}%` }} />
                  </div>
                )}
              </div>
              {m.earned && <span className="text-xs font-medium text-success">Conseguido</span>}
            </Card>
          ))}
        </div>
      </section>
    </div>
  )
}
