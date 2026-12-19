import { useMemo, useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  Award,
  CalendarDays,
  Check,
  Dumbbell,
  FileJson,
  FileText,
  GitCompare,
  Lightbulb,
  ListChecks,
  Repeat,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react'
import { DIMENSIONS } from '../data/dimensions'
import { DIMENSION_ORDER } from '../data/questions'
import { Button, Card, Disclaimer, EmptyState, LevelBadge, ScoreBar, SectionTitle } from '../components/ui'
import { DimensionIcon } from '../components/DimensionIcon'
import { DataTable, ScoreBars, ScoresRadar, StrengthGrowthChart, SHORT_NAMES } from '../components/Charts'
import { useConfirm } from '../components/ConfirmDialog'
import { useToast } from '../components/Toast'
import { navigate } from '../lib/router'
import { useStore } from '../lib/store'
import { buildProfile, levelFor } from '../lib/scoring'
import { buildPlan, growthIntro, strengthsIntro } from '../lib/plan'
import { buildExport, downloadFile } from '../lib/storage'
import { fileDate, formatDate, formatDateTime } from '../lib/format'
import type { Assessment } from '../lib/types'

const SECTIONS = [
  ['resumen', 'Resumen'],
  ['graficos', 'Gráficos'],
  ['dimensiones', 'Dimensiones'],
  ['fortalezas', 'Fortalezas'],
  ['mejora', 'Áreas de mejora'],
  ['plan', 'Plan'],
] as const

export default function ResultsPage({ id }: { id: string }) {
  const { history } = useStore()
  const assessment = history.find((a) => a.id === id)
  if (!assessment)
    return (
      <div className="mx-auto max-w-xl pt-16">
        <EmptyState
          icon={<FileText className="size-5" />}
          title="No encontramos esta evaluación"
          description="Puede que se haya eliminado o que el enlace no sea correcto. Tus evaluaciones guardadas están en el historial."
          action={
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => navigate('/historial')}>
                Ir al historial
              </Button>
              <Button onClick={() => navigate('/')}>Ir al inicio</Button>
            </div>
          }
        />
      </div>
    )
  return <Report assessment={assessment} />
}

function Report({ assessment }: { assessment: Assessment }) {
  const { history, settings, deleteAssessment, togglePlanItem } = useStore()
  const confirm = useConfirm()
  const toast = useToast()
  const [pdfLoading, setPdfLoading] = useState(false)
  const { scores } = assessment
  const profile = useMemo(() => buildProfile(scores), [scores])
  const plan = useMemo(() => buildPlan(scores), [scores])
  const idx = history.findIndex((a) => a.id === assessment.id)
  const previous = idx > 0 ? history[idx - 1] : null
  const numeric = settings.showNumericScores

  const exportJson = () => {
    const bundle = buildExport([assessment])
    downloadFile(`personalidad-360-${fileDate(assessment.completedAt)}.json`, JSON.stringify(bundle, null, 2))
    toast.show('Resultados exportados en JSON.')
  }

  const exportPdf = async () => {
    setPdfLoading(true)
    try {
      const { generatePdf } = await import('../lib/pdf')
      const blob = await generatePdf(assessment, settings.name)
      downloadFile(`informe-personalidad-360-${fileDate(assessment.completedAt)}.pdf`, blob)
      toast.show('Informe PDF generado.')
    } catch (e) {
      console.error(e)
      toast.show('No se ha podido generar el PDF. Inténtalo de nuevo.', 'error')
    } finally {
      setPdfLoading(false)
    }
  }

  const remove = async () => {
    const ok = await confirm({
      title: '¿Eliminar esta evaluación?',
      message: `Se eliminará la evaluación del ${formatDate(assessment.completedAt)} con todas sus respuestas y su plan. Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar evaluación',
      tone: 'danger',
    })
    if (!ok) return
    deleteAssessment(assessment.id)
    toast.show('Evaluación eliminada.')
    navigate('/historial', { force: true })
  }

  const done = new Set(assessment.plan.done)
  const totalActions = plan.weeks.reduce((n, w) => n + w.actions.length, 0)
  const doneCount = plan.weeks.reduce((n, w) => n + w.actions.filter((a) => done.has(a.key)).length, 0)

  return (
    <div className="pt-8 sm:pt-12">
      {/* Cabecera */}
      <div className="anim-fade-up">
        <button onClick={() => navigate('/historial')} className="inline-flex items-center gap-1.5 rounded-lg text-sm text-ink-3 hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> Historial
        </button>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold tracking-[0.08em] text-accent uppercase">Informe de resultados</p>
            <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              {settings.name ? `Informe de ${settings.name}` : 'Tu informe Personalidad 360'}
            </h1>
            <p className="mt-2 flex items-center gap-2 text-sm text-ink-2">
              <CalendarDays className="size-4 text-ink-3" aria-hidden /> Realizado el {formatDateTime(assessment.completedAt)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={exportPdf} loading={pdfLoading} icon={<FileText className="size-4" />}>
              Descargar PDF
            </Button>
            <Button variant="secondary" onClick={exportJson} icon={<FileJson className="size-4" />}>
              JSON
            </Button>
            {previous && (
              <Button variant="secondary" onClick={() => navigate(`/comparar?a=${previous.id}&b=${assessment.id}`)} icon={<GitCompare className="size-4" />}>
                Comparar con la anterior
              </Button>
            )}
            <Button variant="ghost" onClick={remove} icon={<Trash2 className="size-4" />} aria-label="Eliminar evaluación">
              <span className="hidden sm:inline">Eliminar</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Subnavegación */}
      <nav aria-label="Secciones del informe" className="no-print sticky top-14 z-30 -mx-4 mt-8 border-b border-line bg-canvas/85 px-4 backdrop-blur-xl sm:-mx-6 sm:px-6">
        <div className="flex gap-1 overflow-x-auto py-2 [scrollbar-width:none]">
          {SECTIONS.map(([id, label]) => (
            <a key={id} href={`#/resultados/${assessment.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: settings.reduceMotion ? 'auto' : 'smooth', block: 'start' }) }} className="shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-medium text-ink-2 hover:bg-surface hover:text-ink">
              {label}
            </a>
          ))}
        </div>
      </nav>

      {/* Resumen */}
      <section id="resumen" className="scroll-mt-32 pt-10" aria-labelledby="t-resumen">
        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <Card className="anim-fade-up relative overflow-hidden p-6 sm:p-8">
            <div className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-accent/10 blur-3xl" aria-hidden />
            <p className="text-xs font-semibold tracking-[0.08em] text-ink-3 uppercase">Perfil general</p>
            <h2 id="t-resumen" className="mt-2 text-2xl font-semibold tracking-tight text-ink">
              {profile.title}
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{profile.description}</p>
            <h3 className="mt-6 text-sm font-semibold text-ink">Principales tendencias</h3>
            <ul className="mt-2 space-y-2">
              {profile.trends.map((t) => (
                <li key={t} className="flex gap-2.5 text-sm leading-relaxed text-ink-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
          </Card>
          <div className="grid gap-4">
            <Card className="anim-fade-up p-6" style={{ animationDelay: '60ms' }}>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <span className="size-2.5 rounded-full bg-s1" aria-hidden /> Dimensiones más desarrolladas
              </h3>
              <ol className="mt-3 space-y-2.5">
                {profile.strengths.map((d) => (
                  <MiniRow key={d} id={d} score={scores[d]} numeric={numeric} color="var(--s1)" />
                ))}
              </ol>
            </Card>
            <Card className="anim-fade-up p-6" style={{ animationDelay: '120ms' }}>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <span className="size-2.5 rounded-full bg-s2" aria-hidden /> Podrían trabajarse más
              </h3>
              <ol className="mt-3 space-y-2.5">
                {profile.growthAreas.map((d) => (
                  <MiniRow key={d} id={d} score={scores[d]} numeric={numeric} color="var(--s2)" />
                ))}
              </ol>
            </Card>
          </div>
        </div>
      </section>

      {/* Gráficos */}
      <section id="graficos" className="scroll-mt-32 pt-16" aria-labelledby="t-graficos">
        <SectionTitle id="t-graficos" eyebrow="Visualización" title="Tu perfil de un vistazo" description="Cada dimensión se puntúa de 0 a 100 por separado. Pasa el cursor o toca un elemento para ver el detalle." />
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-5 sm:p-6">
            <h3 className="text-sm font-semibold text-ink">Radar de las diez dimensiones</h3>
            <p className="mt-0.5 text-xs text-ink-3">Cuanto más lejos del centro, mayor puntuación.</p>
            <ScoresRadar series={[{ key: 'score', label: 'Puntuación', scores, color: 'var(--s1)' }]} />
            <DataTable caption="Puntuaciones por dimensión" columns={['Dimensión', 'Puntuación', 'Nivel']} rows={DIMENSION_ORDER.map((d) => [DIMENSIONS[d].name, scores[d], levelFor(scores[d]).label])} />
          </Card>
          <Card className="p-5 sm:p-6">
            <h3 className="text-sm font-semibold text-ink">Puntuaciones ordenadas</h3>
            <p className="mb-3 mt-0.5 text-xs text-ink-3">De mayor a menor. La línea discontinua marca el punto medio de la escala.</p>
            <ScoreBars scores={scores} strengths={profile.strengths} growth={profile.growthAreas} />
          </Card>
        </div>
        <Card className="mt-4 p-5 sm:p-6">
          <h3 className="text-sm font-semibold text-ink">Fortalezas frente a áreas de desarrollo</h3>
          <p className="mb-3 mt-0.5 text-xs text-ink-3">
            Tus cinco dimensiones más altas junto a las tres con más margen de crecimiento. Distancia entre la más alta y la más baja:{' '}
            {profile.spread} puntos.
          </p>
          <StrengthGrowthChart scores={scores} strengths={profile.strengths} growth={profile.growthAreas} />
          <DataTable
            caption="Fortalezas y áreas de desarrollo"
            columns={['Dimensión', 'Grupo', 'Puntuación']}
            rows={[...profile.strengths.map((d) => [DIMENSIONS[d].name, 'Fortaleza', scores[d]]), ...profile.growthAreas.map((d) => [DIMENSIONS[d].name, 'Área de desarrollo', scores[d]])]}
          />
        </Card>
      </section>

      {/* Dimensiones */}
      <section id="dimensiones" className="scroll-mt-32 pt-16" aria-labelledby="t-dim">
        <SectionTitle
          id="t-dim"
          eyebrow="Resultados individuales"
          title="Las diez dimensiones en detalle"
          description="Los niveles describen tendencias según tus respuestas de hoy, no etiquetas fijas. Pueden variar con el tiempo, el contexto y la etapa vital."
        />
        <div className="grid gap-4 md:grid-cols-2">
          {DIMENSION_ORDER.map((d) => {
            const c = DIMENSIONS[d]
            const lvl = levelFor(scores[d])
            const txt = c.levels[lvl.id]
            return (
              <Card key={d} className="p-6">
                <div className="flex items-start gap-3">
                  <DimensionIcon id={d} tile />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-semibold text-ink">{c.name}</h3>
                      <div className="flex items-center gap-2">
                        <LevelBadge score={scores[d]} />
                        {numeric && <span className="tabular text-lg font-semibold text-ink">{scores[d]}</span>}
                      </div>
                    </div>
                    <p className="text-[13px] text-ink-3">{c.tagline}</p>
                  </div>
                </div>
                <div className="mt-4">
                  <ScoreBar score={scores[d]} label={`${c.name}: ${scores[d]} de 100`} />
                  <div className="mt-1 flex justify-between text-[10px] text-ink-3">
                    <span>0</span>
                    <span>50</span>
                    <span>100</span>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-ink-2">{txt.meaning}</p>
                <div className="mt-4 rounded-xl bg-surface-2 p-3.5">
                  <p className="text-xs font-semibold text-ink">En la vida cotidiana</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-2">{txt.example}</p>
                </div>
              </Card>
            )
          })}
        </div>
      </section>

      {/* Fortalezas */}
      <section id="fortalezas" className="scroll-mt-32 pt-16" aria-labelledby="t-fort">
        <SectionTitle id="t-fort" eyebrow="Fortalezas" title="Tus cinco dimensiones más destacadas" description={strengthsIntro(scores, profile.strengths)} />
        <div className="grid gap-4 lg:grid-cols-2">
          {profile.strengths.map((d, i) => {
            const c = DIMENSIONS[d]
            return (
              <Card key={d} className={`p-6 ${i === 0 ? 'lg:col-span-2' : ''}`}>
                <div className="flex items-center gap-3">
                  <span className="tabular flex size-7 items-center justify-center rounded-full bg-s1 text-xs font-bold text-white">{i + 1}</span>
                  <h3 className="flex-1 text-base font-semibold text-ink">{c.name}</h3>
                  <LevelBadge score={scores[d]} />
                  {numeric && <span className="tabular text-sm font-semibold text-ink">{scores[d]}</span>}
                </div>
                <div className={`mt-4 grid gap-5 ${i === 0 ? 'md:grid-cols-3' : ''}`}>
                  <Block icon={<Award className="size-4" />} title="Qué puede aportarte">
                    <p>{c.strength.contributes}</p>
                  </Block>
                  <Block icon={<Sparkles className="size-4" />} title="Cómo aprovecharla">
                    <ul className="space-y-1.5">
                      {c.strength.leverage.map((l) => (
                        <li key={l} className="flex gap-2">
                          <Check className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
                          {l}
                        </li>
                      ))}
                    </ul>
                  </Block>
                  <Block icon={<Target className="size-4" />} title="Especialmente útil en">
                    <div className="flex flex-wrap gap-1.5">
                      {c.strength.situations.map((s) => (
                        <span key={s} className="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-xs text-ink-2">
                          {s}
                        </span>
                      ))}
                    </div>
                  </Block>
                </div>
              </Card>
            )
          })}
        </div>
      </section>

      {/* Áreas de mejora */}
      <section id="mejora" className="scroll-mt-32 pt-16" aria-labelledby="t-mejora">
        <SectionTitle id="t-mejora" eyebrow="Áreas de desarrollo" title="Dónde puedes seguir creciendo" description={growthIntro(scores, profile.growthAreas)} />
        <div className="grid gap-4">
          {profile.growthAreas.map((d) => {
            const c = DIMENSIONS[d]
            return (
              <Card key={d} className="p-6">
                <div className="flex flex-wrap items-center gap-3">
                  <DimensionIcon id={d} tile />
                  <h3 className="flex-1 text-base font-semibold text-ink">{c.name}</h3>
                  <LevelBadge score={scores[d]} />
                  {numeric && <span className="tabular text-sm font-semibold text-ink">{scores[d]}</span>}
                </div>
                <div className="mt-5 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                  <Block icon={<Target className="size-4" />} title="Qué podrías trabajar">
                    <ul className="space-y-1.5">
                      {c.growth.aspects.map((a) => (
                        <li key={a} className="flex gap-2">
                          <span className="mt-2 size-1 shrink-0 rounded-full bg-ink-3" aria-hidden />
                          {a}
                        </li>
                      ))}
                    </ul>
                  </Block>
                  <Block icon={<Lightbulb className="size-4" />} title="Recomendaciones prácticas">
                    <ul className="space-y-1.5">
                      {c.growth.recommendations.map((r) => (
                        <li key={r} className="flex gap-2">
                          <Check className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
                          {r}
                        </li>
                      ))}
                    </ul>
                  </Block>
                  <Block icon={<Dumbbell className="size-4" />} title={`Ejercicio: ${c.growth.exercise.title}`}>
                    <p>{c.growth.exercise.description}</p>
                  </Block>
                  <Block icon={<Repeat className="size-4" />} title="Para tu rutina">
                    <ul className="space-y-1.5">
                      {c.growth.routine.map((r) => (
                        <li key={r} className="flex gap-2">
                          <span className="mt-2 size-1 shrink-0 rounded-full bg-ink-3" aria-hidden />
                          {r}
                        </li>
                      ))}
                    </ul>
                  </Block>
                </div>
              </Card>
            )
          })}
        </div>
      </section>

      {/* Plan */}
      <section id="plan" className="scroll-mt-32 pt-16" aria-labelledby="t-plan">
        <SectionTitle
          id="t-plan"
          eyebrow="Plan de desarrollo personal"
          title="Tu plan para las próximas cuatro semanas"
          description="Generado a partir de tus puntuaciones: se apoya en tus tres dimensiones más altas para trabajar las tres con más margen. Adáptalo a tu situación."
        />
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="p-6">
            <h3 className="text-sm font-semibold text-ink">Fortalezas que conviene aprovechar</h3>
            <ul className="mt-3 space-y-2">
              {plan.strengths.map((d) => (
                <li key={d} className="flex items-center gap-3 text-sm text-ink-2">
                  <DimensionIcon id={d} className="size-4 text-s1" />
                  <span className="flex-1 text-ink">{DIMENSIONS[d].name}</span>
                  <span className="text-xs">{levelFor(scores[d]).label}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-6">
            <h3 className="text-sm font-semibold text-ink">Áreas que se podrían trabajar</h3>
            <ul className="mt-3 space-y-2">
              {plan.growth.map((d) => (
                <li key={d} className="flex items-center gap-3 text-sm text-ink-2">
                  <DimensionIcon id={d} className="size-4 text-s2" />
                  <span className="flex-1 text-ink">{DIMENSIONS[d].name}</span>
                  <span className="text-xs">{levelFor(scores[d]).label}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <Card className="mt-4 p-6">
          <h3 className="text-sm font-semibold text-ink">Cinco recomendaciones prácticas</h3>
          <ol className="mt-4 grid gap-3 md:grid-cols-2">
            {plan.recommendations.map((r, i) => (
              <li key={i} className="flex gap-3 rounded-xl border border-line p-4">
                <span className="tabular flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent-soft-ink">{i + 1}</span>
                <div>
                  <p className="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">
                    {r.kind === 'palanca' ? 'Usa una fortaleza' : SHORT_NAMES[r.dimension]}
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-ink-2">{r.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>

        <Card className="mt-4 p-6">
          <h3 className="text-sm font-semibold text-ink">Objetivos personales sugeridos</h3>
          <ul className="mt-3 grid gap-3 md:grid-cols-3">
            {plan.goals.map((g) => (
              <li key={g.dimension} className="rounded-xl bg-surface-2 p-4">
                <p className="flex items-center gap-2 text-xs font-semibold text-ink">
                  <DimensionIcon id={g.dimension} className="size-3.5 text-accent" /> {DIMENSIONS[g.dimension].name}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{g.text}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="mt-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <ListChecks className="size-4 text-accent" aria-hidden /> Acciones semanales
            </h3>
            <div className="flex items-center gap-3 text-xs text-ink-3">
              <span className="tabular">
                {doneCount} de {totalActions} completadas
              </span>
              <div className="w-24">
                <ScoreBar score={Math.round((doneCount / totalActions) * 100)} size="sm" animate={false} color="var(--success)" label="Progreso del plan" />
              </div>
            </div>
          </div>
          <p className="mt-1 text-xs text-ink-3">Marca las acciones a medida que las completes. Tu progreso se guarda con esta evaluación.</p>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {plan.weeks.map((w) => (
              <div key={w.title} className="rounded-xl border border-line p-4">
                <p className="text-sm font-semibold text-ink">{w.title}</p>
                <ul className="mt-3 space-y-1">
                  {w.actions.map((a) => {
                    const checked = done.has(a.key)
                    return (
                      <li key={a.key}>
                        <label className="flex cursor-pointer gap-3 rounded-lg p-1.5 text-sm hover:bg-surface-2">
                          <input type="checkbox" checked={checked} onChange={() => togglePlanItem(assessment.id, a.key)} className="peer sr-only" />
                          <span
                            className={`mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-md border-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-accent ${
                              checked ? 'border-success bg-success' : 'border-line-strong'
                            }`}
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
              </div>
            ))}
          </div>
        </Card>
      </section>

      <Card className="mt-16 border-dashed bg-surface-2 p-6 shadow-none">
        <h2 className="text-sm font-semibold text-ink">Cómo interpretar este informe</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-3">
          Cada puntuación se obtiene solo con las cinco respuestas de su dimensión: se invierten los ítems formulados en sentido contrario, se
          calcula la media (1–5) y se transforma a una escala de 0 a 100. Las diferencias de menos de 10 puntos entre dimensiones o entre
          evaluaciones pueden deberse a variaciones normales en la forma de responder.{' '}
          <button onClick={() => navigate('/metodologia')} className="font-medium text-accent hover:underline">
            Ver metodología completa
          </button>
        </p>
        <div className="mt-3">
          <Disclaimer />
        </div>
      </Card>
    </div>
  )
}

function MiniRow({ id, score, numeric, color }: { id: Assessment['summary']['strengths'][number]; score: number; numeric: boolean; color: string }) {
  return (
    <li>
      <div className="mb-1 flex items-center justify-between gap-2 text-sm">
        <span className="flex items-center gap-2 text-ink">
          <DimensionIcon id={id} className="size-3.5 text-ink-3" />
          {DIMENSIONS[id].name}
        </span>
        <span className="tabular text-xs text-ink-2">{numeric ? `${score} · ${levelFor(score).label}` : levelFor(score).label}</span>
      </div>
      <ScoreBar score={score} size="sm" color={color} label={`${DIMENSIONS[id].name}: ${score}`} />
    </li>
  )
}

function Block({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="text-sm leading-relaxed text-ink-2">
      <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-ink">
        <span className="text-accent">{icon}</span>
        {title}
      </p>
      {children}
    </div>
  )
}
