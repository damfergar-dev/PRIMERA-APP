import { ArrowRight, BarChart3, Clock, FileText, Flame, History, Lock, ListChecks, LogIn, Play, RotateCcw, Sparkles, Target } from 'lucide-react'
import { DIMENSIONS } from '../data/dimensions'
import { DIMENSION_ORDER, ESTIMATED_MINUTES, QUESTIONS } from '../data/questions'
import { Button, Card, Disclaimer } from '../components/ui'
import { DimensionIcon } from '../components/DimensionIcon'
import { useConfirm } from '../components/ConfirmDialog'
import { navigate } from '../lib/router'
import { useStore } from '../lib/store'
import { formatDate } from '../lib/format'

export default function HomePage() {
  const { draft, discardDraft, history, settings, cloudEnabled, user } = useStore()
  const confirm = useConfirm()
  const answered = draft ? Object.keys(draft.answers).length : 0
  const last = history[history.length - 1]

  const startNew = async () => {
    if (draft && answered > 0) {
      const ok = await confirm({
        title: '¿Empezar un test nuevo?',
        message: `Tienes un test en curso con ${answered} de ${QUESTIONS.length} respuestas. Si empiezas de nuevo, esas respuestas se descartarán. Tus evaluaciones completadas no se verán afectadas.`,
        confirmLabel: 'Descartar y empezar',
        tone: 'danger',
      })
      if (!ok) return
      discardDraft()
    }
    navigate('/test?nuevo=1')
  }

  return (
    <div className="pt-10 sm:pt-16">
      {/* Hero */}
      <section className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="anim-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-2 shadow-card">
            <Lock className="size-3.5 text-accent" aria-hidden />{' '}
            {cloudEnabled ? 'Gratis · privado · con cuenta o sin registro' : 'Privado · sin registro · tus datos no salen de este dispositivo'}
          </span>
          <h1 className="mt-5 text-[2.5rem] leading-[1.05] font-semibold tracking-[-0.03em] text-ink sm:text-6xl">
            {settings.name ? <>{settings.name}, conócete</> : 'Conócete'}
            <br />
            <span className="bg-gradient-to-r from-accent to-[#7c5cff] bg-clip-text text-transparent dark:to-[#a48bff]">con más claridad.</span>
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-ink-2">
            Personalidad 360 es un cuestionario de autoconocimiento que analiza diez dimensiones de tu forma de ser y de actuar. Recibirás un
            informe visual con tus fortalezas, tus áreas de desarrollo y un plan práctico, y podrás seguir tu evolución con el tiempo.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {draft && answered > 0 ? (
              <>
                <Button size="lg" icon={<Play className="size-4" />} onClick={() => navigate('/test')}>
                  Continuar test ({answered}/{QUESTIONS.length})
                </Button>
                <Button size="lg" variant="secondary" icon={<RotateCcw className="size-4" />} onClick={startNew}>
                  Empezar de nuevo
                </Button>
              </>
            ) : (
              <Button size="lg" onClick={startNew}>
                Comenzar el test <ArrowRight className="size-4" />
              </Button>
            )}
            {last && (
              <Button size="lg" variant="ghost" icon={<FileText className="size-4" />} onClick={() => navigate(`/resultados/${last.id}`)}>
                Ver último informe
              </Button>
            )}
            {cloudEnabled && !user && !last && (
              <Button size="lg" variant="ghost" icon={<LogIn className="size-4" />} onClick={() => navigate('/cuenta')}>
                Crear cuenta o entrar
              </Button>
            )}
          </div>

          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-line pt-6">
            {[
              { k: 'Preguntas', v: QUESTIONS.length },
              { k: 'Dimensiones', v: DIMENSION_ORDER.length },
              { k: 'Minutos', v: ESTIMATED_MINUTES },
            ].map((s) => (
              <div key={s.k}>
                <dt className="text-xs font-medium text-ink-3">{s.k}</dt>
                <dd className="tabular mt-1 text-2xl font-semibold tracking-tight text-ink">{s.v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <PreviewCard />
      </section>

      {last && (
        <Card className="anim-fade-up mt-12 flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <History className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-medium text-ink">Última evaluación: {formatDate(last.completedAt)}</p>
              <p className="text-[13px] text-ink-3">
                {last.summary.profileTitle} · {history.length} {history.length === 1 ? 'evaluación guardada' : 'evaluaciones guardadas'}
              </p>
            </div>
          </div>
          <Button variant="secondary" onClick={() => navigate('/historial')}>
            Ver historial y evolución
          </Button>
        </Card>
      )}

      {/* Dimensiones */}
      <section className="mt-24" aria-labelledby="dims-title">
        <p className="text-xs font-semibold tracking-[0.08em] text-accent uppercase">Qué analiza</p>
        <h2 id="dims-title" className="mt-1.5 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          Diez dimensiones, cinco preguntas cada una
        </h2>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-2">
          Cada dimensión se evalúa con cinco afirmaciones sobre comportamientos y tendencias, y recibe su propia puntuación de 0 a 100.
        </p>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {DIMENSION_ORDER.map((id, i) => (
            <Card key={id} className="anim-fade-up p-4" style={{ animationDelay: `${i * 35}ms` }}>
              <DimensionIcon id={id} tile />
              <h3 className="mt-3 text-sm font-semibold text-ink">{DIMENSIONS[id].name}</h3>
              <p className="mt-1 text-[13px] leading-snug text-ink-3">{DIMENSIONS[id].tagline}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Qué obtendrás */}
      <section className="mt-24 grid gap-10 lg:grid-cols-2" aria-labelledby="get-title">
        <div>
          <p className="text-xs font-semibold tracking-[0.08em] text-accent uppercase">Resultados</p>
          <h2 id="get-title" className="mt-1.5 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Un informe completo, no solo una puntuación
          </h2>
          <ul className="mt-8 space-y-5">
            {[
              { icon: BarChart3, t: 'Perfil visual', d: 'Gráfico radar, barras por dimensión y comparativa entre fortalezas y áreas de desarrollo.' },
              { icon: Sparkles, t: 'Interpretación de cada dimensión', d: 'Nivel descriptivo, qué significa y cómo suele manifestarse en el día a día.' },
              { icon: Target, t: 'Fortalezas y áreas de mejora', d: 'Qué pueden aportarte, cómo aprovecharlas y ejercicios concretos para crecer.' },
              { icon: ListChecks, t: 'Plan de desarrollo de 4 semanas', d: 'Recomendaciones, objetivos y acciones semanales que puedes ir marcando.' },
              { icon: History, t: 'Historial y evolución', d: 'Repite el test cuando quieras, compara evaluaciones y observa tus cambios.' },
              { icon: Flame, t: 'Seguimiento diario', d: 'Check-ins de ánimo y energía, un reto cada día, diario de reflexión, mini-tests e hitos.' },
              { icon: FileText, t: 'Informe PDF y exportación JSON', d: 'Descarga un informe profesional o una copia de tus datos.' },
            ].map(({ icon: Icon, t, d }) => (
              <li key={t} className="flex gap-4">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-accent shadow-card">
                  <Icon className="size-4" aria-hidden />
                </span>
                <div>
                  <p className="text-[15px] font-medium text-ink">{t}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-ink-2">{d}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-4">
          <Card className="p-6">
            <h3 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
              <Clock className="size-4 text-accent" aria-hidden /> Cómo funciona
            </h3>
            <ol className="mt-4 space-y-4">
              {[
                ['Responde con sinceridad', `${QUESTIONS.length} afirmaciones, una por pantalla. Indica tu grado de acuerdo según cómo te comportas realmente, no cómo te gustaría ser. No hay respuestas correctas.`],
                ['Tu progreso se guarda solo', 'Puedes cerrar la aplicación y continuar más tarde desde la misma pregunta. También puedes volver atrás y cambiar respuestas.'],
                ['Recibe tu informe', 'Al terminar verás tus resultados al instante. Quedan guardados en tu historial para que puedas compararlos en el futuro.'],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-3">
                  <span className="tabular flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-ink">{i + 1}</span>
                  <div>
                    <p className="text-sm font-medium text-ink">{t}</p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-ink-2">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
          <Card className="border-dashed bg-surface-2 p-6 shadow-none">
            <h3 className="text-sm font-semibold text-ink">Una herramienta orientativa</h3>
            <div className="mt-2">
              <Disclaimer />
            </div>
          </Card>
        </div>
      </section>

      <section className="mt-24 rounded-3xl border border-line bg-surface px-6 py-12 text-center shadow-card sm:px-12">
        <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">¿Empezamos?</h2>
        <p className="mx-auto mt-2 max-w-md text-[15px] text-ink-2">Reserva unos {ESTIMATED_MINUTES} minutos en un momento tranquilo.</p>
        <div className="mt-6 flex justify-center">
          {draft && answered > 0 ? (
            <Button size="lg" icon={<Play className="size-4" />} onClick={() => navigate('/test')}>
              Continuar donde lo dejé
            </Button>
          ) : (
            <Button size="lg" onClick={startNew}>
              Comenzar el test <ArrowRight className="size-4" />
            </Button>
          )}
        </div>
      </section>
    </div>
  )
}

/** Ilustración del informe (decorativa, no muestra datos reales). */
function PreviewCard() {
  const n = 10
  const values = [0.82, 0.64, 0.74, 0.5, 0.68, 0.58, 0.86, 0.7, 0.46, 0.78]
  const cx = 130
  const cy = 120
  const R = 88
  const pt = (i: number, r: number) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2
    return [cx + Math.cos(a) * R * r, cy + Math.sin(a) * R * r]
  }
  const poly = (r: (i: number) => number) => Array.from({ length: n }, (_, i) => pt(i, r(i)).join(',')).join(' ')
  return (
    <div className="anim-fade-up relative hidden lg:block" style={{ animationDelay: '120ms' }} aria-hidden>
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-accent/15 via-transparent to-[#7c5cff]/10 blur-2xl" />
      <Card className="overflow-hidden p-0 shadow-pop">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <div className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-line-strong" />
            <span className="size-2.5 rounded-full bg-line-strong" />
            <span className="size-2.5 rounded-full bg-line-strong" />
          </div>
          <span className="text-[11px] font-medium text-ink-3">Vista ilustrativa del informe</span>
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-2 p-5">
          <svg viewBox="0 0 260 240" className="w-full">
            {[0.25, 0.5, 0.75, 1].map((r) => (
              <polygon key={r} points={poly(() => r)} fill="none" stroke="var(--grid)" strokeWidth="1" />
            ))}
            {Array.from({ length: n }, (_, i) => {
              const [x, y] = pt(i, 1)
              return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--grid)" strokeWidth="1" />
            })}
            <polygon points={poly((i) => values[i])} fill="var(--s1)" fillOpacity="0.14" stroke="var(--s1)" strokeWidth="2" strokeLinejoin="round" />
            {values.map((v, i) => {
              const [x, y] = pt(i, v)
              return <circle key={i} cx={x} cy={y} r="3.5" fill="var(--s1)" stroke="var(--surface)" strokeWidth="2" />
            })}
          </svg>
          <div className="flex w-36 flex-col justify-center gap-3">
            {DIMENSION_ORDER.slice(0, 5).map((id, i) => (
              <div key={id}>
                <div className="mb-1 flex justify-between text-[11px] text-ink-2">
                  <span className="truncate">{DIMENSIONS[id].name}</span>
                </div>
                <div className="h-1.5 rounded-full bg-track">
                  <div className="anim-grow h-full rounded-full bg-s1" style={{ width: `${values[i] * 100}%`, animationDelay: `${300 + i * 80}ms` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 border-t border-line text-center">
          {['Fortalezas', 'Áreas de mejora', 'Plan de 4 semanas'].map((t) => (
            <div key={t} className="border-r border-line px-2 py-3 text-[11px] font-medium text-ink-2 last:border-r-0">
              {t}
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
