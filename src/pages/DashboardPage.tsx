import { ArrowRight, CalendarClock, Check, ClipboardList, Flame, Gauge, ListChecks, NotebookPen, PenLine, Play, Sparkles, Target, Trophy } from 'lucide-react'
import { DIMENSIONS } from '../data/dimensions'
import { QUESTIONS } from '../data/questions'
import { Button, Card, ScoreBar } from '../components/ui'
import { DimensionIcon } from '../components/DimensionIcon'
import { MoodEnergyChart, ScoresRadar } from '../components/Charts'
import { navigate } from '../lib/router'
import { useStore } from '../lib/store'
import { buildPlan } from '../lib/plan'
import { currentStreak, dailyChallenge, isoWeek, localDate, milestones, planStatus, retestStatus, weeklyPrompt } from '../lib/progress'
import { formatDate } from '../lib/format'
import { levelFor } from '../lib/scoring'

export default function DashboardPage() {
  const store = useStore()
  const { history, checkins, journal, pulses, settings, draft } = store
  const last = history[history.length - 1]
  const today = localDate()
  const todayCheckin = checkins.find((c) => c.date === today)
  const streak = currentStreak(checkins, today)
  const status = planStatus(last)
  const challenge = dailyChallenge(last, today)
  const prompt = weeklyPrompt(last, today)
  const retest = retestStatus(last)
  const plan = buildPlan(last.scores)
  const week = plan.weeks[status.week - 1]
  const done = new Set(last.plan.done)
  const thisWeek = isoWeek(today)
  const weekEntry = journal.find((j) => {
    const w = isoWeek(localDate(new Date(j.createdAt)))
    return w.year === thisWeek.year && w.week === thisWeek.week
  })
  const ms = milestones({ history, checkins, journal, pulses })
  const earned = ms.filter((m) => m.earned)
  const next = ms.filter((m) => !m.earned).sort((a, b) => b.progress - a.progress)[0]
  const month = today.slice(0, 7)
  const monthCount = checkins.filter((c) => c.date.startsWith(month)).length
  const answeredDraft = draft ? Object.keys(draft.answers).length : 0
  const hour = new Date().getHours()
  const hello = hour < 13 ? 'Buenos días' : hour < 21 ? 'Buenas tardes' : 'Buenas noches'

  const toggleChallenge = () => {
    const base = todayCheckin ?? { date: today, mood: null, energy: null, focus: challenge.dimension, challengeDone: false, note: '' }
    store.saveCheckin({ ...base, challengeDone: !base.challengeDone, updatedAt: new Date().toISOString() })
  }

  return (
    <div className="pt-8 sm:pt-12">
      <div className="anim-fade-up flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-ink-3 first-letter:uppercase">{new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {hello}
            {settings.name ? `, ${settings.name}` : ''}
          </h1>
          <p className="mt-2 text-sm text-ink-2">
            {status.finished ? 'Has completado las cuatro semanas de tu plan.' : `Semana ${status.week} de 4 de tu plan`} · Enfoque:{' '}
            <span className="font-medium text-ink">{DIMENSIONS[status.focus].name}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!todayCheckin?.mood && (
            <Button onClick={() => navigate('/checkin')} icon={<Gauge className="size-4" />}>
              Check-in de hoy
            </Button>
          )}
          <Button variant="secondary" onClick={() => navigate(`/resultados/${last.id}`)}>
            Mi último informe
          </Button>
          <Button variant="ghost" onClick={() => navigate('/test')} icon={<ClipboardList className="size-4" />}>
            {answeredDraft > 0 ? 'Continuar test' : 'Nuevo test'}
          </Button>
        </div>
      </div>

      {store.cloudEnabled && !store.user && (
        <Card className="anim-fade-up mt-6 flex flex-wrap items-center justify-between gap-3 border-accent/30 bg-accent-soft p-4 shadow-none">
          <p className="text-sm text-ink">Estás en modo invitado: tus datos solo están en este navegador. Crea una cuenta gratuita para no perderlos y usarlos en cualquier dispositivo.</p>
          <Button size="sm" onClick={() => navigate('/cuenta')}>
            Crear cuenta
          </Button>
        </Card>
      )}

      {draft && answeredDraft > 0 && (
        <Card className="anim-fade-up mt-6 flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm text-ink">
            Tienes un test en curso: {answeredDraft} de {QUESTIONS.length} respuestas.
          </p>
          <Button size="sm" icon={<Play className="size-3.5" />} onClick={() => navigate('/test')}>
            Continuar
          </Button>
        </Card>
      )}

      {/* Indicadores */}
      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { icon: Flame, label: 'Racha de check-ins', value: `${streak}`, unit: streak === 1 ? 'día' : 'días', note: todayCheckin ? 'Hoy ya has registrado' : streak > 0 ? 'Haz check-in hoy para mantenerla' : 'Empieza hoy' },
          { icon: CalendarClock, label: 'Check-ins este mes', value: `${monthCount}`, unit: '', note: `${checkins.length} en total` },
          { icon: ListChecks, label: 'Acciones del plan', value: `${status.done}`, unit: `de ${status.total}`, note: `${Math.round((status.done / status.total) * 100)} % completado` },
          {
            icon: ClipboardList,
            label: 'Próxima evaluación',
            value: retest.due ? '¡Ya!' : `${retest.daysLeft}`,
            unit: retest.due ? '' : retest.daysLeft === 1 ? 'día' : 'días',
            note: retest.due ? `Han pasado ${retest.daysSince} días` : 'Recomendado cada 30 días',
          },
        ].map((s, i) => (
          <Card key={s.label} className="anim-fade-up p-4 sm:p-5" style={{ animationDelay: `${i * 40}ms` }}>
            <div className="flex items-center justify-between text-ink-3">
              <p className="text-xs font-medium">{s.label}</p>
              <s.icon className="size-4" aria-hidden />
            </div>
            <p className="mt-2 flex items-baseline gap-1.5">
              <span className="tabular text-3xl font-semibold tracking-tight text-ink">{s.value}</span>
              <span className="text-sm text-ink-3">{s.unit}</span>
            </p>
            <p className="mt-0.5 text-xs text-ink-3">{s.note}</p>
          </Card>
        ))}
      </div>

      {retest.due && (
        <Card className="mt-4 flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Sparkles className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-semibold text-ink">Es buen momento para repetir el test</p>
              <p className="text-[13px] text-ink-2">Tu última evaluación es del {formatDate(last.completedAt)}. Compara cómo has cambiado.</p>
            </div>
          </div>
          <Button onClick={() => navigate(draft && answeredDraft > 0 ? '/test' : '/test?nuevo=1')}>
            Repetir el test <ArrowRight className="size-4" />
          </Button>
        </Card>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {/* Reto del día */}
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Target className="size-4 text-accent" aria-hidden /> Reto de hoy
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-xs text-ink-2">
              <DimensionIcon id={challenge.dimension} className="size-3.5" /> {DIMENSIONS[challenge.dimension].name}
            </span>
          </div>
          <p className="mt-4 text-lg leading-snug font-medium text-ink">{challenge.text}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button variant={todayCheckin?.challengeDone ? 'soft' : 'primary'} onClick={toggleChallenge} icon={<Check className="size-4" />}>
              {todayCheckin?.challengeDone ? 'Hecho hoy' : 'Marcar como hecho'}
            </Button>
            <span className="text-xs text-ink-3">El reto cambia cada día y se basa en tu dimensión de enfoque de esta semana.</span>
          </div>
        </Card>

        {/* Check-in */}
        <Card className="p-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Gauge className="size-4 text-accent" aria-hidden /> Check-in de hoy
          </h2>
          {todayCheckin?.mood ? (
            <>
              <dl className="mt-4 grid grid-cols-2 gap-3">
                {[
                  ['Ánimo', ['Muy bajo', 'Bajo', 'Normal', 'Bueno', 'Muy bueno'][todayCheckin.mood - 1]],
                  ['Energía', ['Muy baja', 'Baja', 'Normal', 'Alta', 'Muy alta'][(todayCheckin.energy ?? 3) - 1]],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-surface-2 p-3">
                    <dt className="text-xs text-ink-3">{k}</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
              {todayCheckin.note && <p className="mt-3 line-clamp-2 text-[13px] text-ink-2">«{todayCheckin.note}»</p>}
              <Button variant="ghost" size="sm" className="mt-3" onClick={() => navigate('/checkin')}>
                Editar
              </Button>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm leading-relaxed text-ink-2">Registra tu ánimo y tu energía. Con unos días de datos verás tus tendencias.</p>
              <Button className="mt-4 w-full" onClick={() => navigate('/checkin')}>
                Hacer check-in
              </Button>
            </>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {/* Plan de la semana */}
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <ListChecks className="size-4 text-accent" aria-hidden /> {week.title}
            </h2>
          </div>
          <div className="mt-3">
            <ScoreBar score={Math.round((status.done / status.total) * 100)} size="sm" animate={false} color="var(--success)" label="Progreso del plan" />
          </div>
          <ul className="mt-4 space-y-1">
            {week.actions.map((a) => {
              const checked = done.has(a.key)
              return (
                <li key={a.key}>
                  <label className="flex cursor-pointer gap-3 rounded-lg p-1.5 text-sm hover:bg-surface-2">
                    <input type="checkbox" checked={checked} onChange={() => store.togglePlanItem(last.id, a.key)} className="peer sr-only" />
                    <span
                      className={`mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-md border-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-accent ${checked ? 'border-success bg-success' : 'border-line-strong'}`}
                      aria-hidden
                    >
                      {checked && <Check className="size-3 text-white dark:text-black" strokeWidth={3} />}
                    </span>
                    <span className={`leading-relaxed ${checked ? 'text-ink-3 line-through' : 'text-ink-2'}`}>{a.text}</span>
                  </label>
                </li>
              )
            })}
          </ul>
          <button onClick={() => navigate(`/resultados/${last.id}`)} className="mt-3 text-xs font-medium text-accent hover:underline">
            Ver el plan completo
          </button>
        </Card>

        {/* Reflexión */}
        <Card className="p-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <NotebookPen className="size-4 text-accent" aria-hidden /> Reflexión de la semana
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed font-medium text-ink">{weekEntry ? weekEntry.prompt : prompt.prompt}</p>
          {weekEntry ? (
            <>
              <p className="mt-3 line-clamp-3 text-[13px] text-ink-2">{weekEntry.text}</p>
              <Button variant="secondary" size="sm" className="mt-4" onClick={() => navigate(`/diario/${weekEntry.id}`)} icon={<PenLine className="size-3.5" />}>
                Ver o editar
              </Button>
            </>
          ) : (
            <Button variant="secondary" size="sm" className="mt-4" onClick={() => navigate('/diario/nuevo')} icon={<PenLine className="size-3.5" />}>
              Escribir
            </Button>
          )}
        </Card>

        {/* Mini-test */}
        <Card className="p-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Sparkles className="size-4 text-accent" aria-hidden /> Seguimiento rápido
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-2">
            Vuelve a evaluar solo <strong className="font-medium text-ink">{DIMENSIONS[status.focus].name.toLowerCase()}</strong> con sus cinco preguntas. Lleva un minuto y
            no sustituye al test completo.
          </p>
          <div className="mt-4 rounded-xl bg-surface-2 p-3">
            <div className="mb-1.5 flex justify-between text-xs text-ink-2">
              <span>En tu último test</span>
              <span className="tabular font-semibold text-ink">
                {last.scores[status.focus]} · {levelFor(last.scores[status.focus]).label}
              </span>
            </div>
            <ScoreBar score={last.scores[status.focus]} size="sm" animate={false} />
          </div>
          <Button variant="secondary" size="sm" className="mt-4" onClick={() => navigate(`/seguimiento/${status.focus}`)}>
            Hacer mini-test
          </Button>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Ánimo y energía · últimos 14 días</h2>
            <button onClick={() => navigate('/progreso')} className="text-xs font-medium text-accent hover:underline">
              Ver todo
            </button>
          </div>
          {checkins.length === 0 ? (
            <p className="mt-6 rounded-xl bg-surface-2 p-6 text-center text-sm text-ink-3">Aún no hay check-ins. El gráfico aparecerá cuando registres tu primer día.</p>
          ) : (
            <div className="mt-3">
              <MoodEnergyChart checkins={checkins} days={14} height={190} />
            </div>
          )}
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Tu perfil actual</h2>
            <span className="text-xs text-ink-3">{formatDate(last.completedAt)}</span>
          </div>
          <ScoresRadar series={[{ key: 'score', label: 'Puntuación', scores: last.scores, color: 'var(--s1)' }]} height={250} />
        </Card>
      </div>

      {/* Hitos */}
      <Card className="mt-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Trophy className="size-4 text-accent" aria-hidden /> Hitos · {earned.length} de {ms.length}
          </h2>
          {next && (
            <p className="text-xs text-ink-3">
              Siguiente: <span className="font-medium text-ink-2">{next.title}</span> · {next.description}
            </p>
          )}
        </div>
        <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
          {ms.map((m) => (
            <li
              key={m.id}
              title={m.description}
              className={`flex flex-col items-center gap-2 rounded-xl border p-3 text-center ${m.earned ? 'border-accent/30 bg-accent-soft' : 'border-line'}`}
            >
              <span className={`flex size-9 items-center justify-center rounded-full ${m.earned ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink-3'}`}>
                <Trophy className="size-4" aria-hidden />
              </span>
              <span className={`text-[11px] leading-tight font-medium ${m.earned ? 'text-ink' : 'text-ink-3'}`}>{m.title}</span>
              {!m.earned && (
                <span className="h-1 w-full overflow-hidden rounded-full bg-track" aria-label={`${Math.round(m.progress * 100)} %`}>
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${m.progress * 100}%` }} />
                </span>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
