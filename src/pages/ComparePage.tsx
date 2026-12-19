import { ArrowDownRight, ArrowLeft, ArrowUpRight, GitCompare, Minus } from 'lucide-react'
import { DIMENSIONS } from '../data/dimensions'
import { DIMENSION_ORDER } from '../data/questions'
import { Button, Card, EmptyState, SectionTitle } from '../components/ui'
import { CompareBars, DataTable, ScoresRadar } from '../components/Charts'
import { DimensionIcon } from '../components/DimensionIcon'
import { navigate } from '../lib/router'
import { useStore } from '../lib/store'
import { levelFor } from '../lib/scoring'
import { formatDate, formatShortDate, signed } from '../lib/format'

const SIGNIFICANT = 10

export default function ComparePage({ a, b }: { a: string; b: string }) {
  const { history } = useStore()
  const A = history.find((h) => h.id === a)
  const B = history.find((h) => h.id === b)

  if (!A || !B || A.id === B.id)
    return (
      <div className="mx-auto max-w-xl pt-16">
        <EmptyState
          icon={<GitCompare className="size-5" />}
          title={history.length < 2 ? 'Necesitas al menos dos evaluaciones' : 'Selecciona dos evaluaciones distintas'}
          description={
            history.length < 2
              ? 'Repite el test para poder comparar tus resultados a lo largo del tiempo.'
              : 'No encontramos las evaluaciones indicadas. Elige dos desde el historial.'
          }
          action={<Button onClick={() => navigate(history.length < 2 ? '/test' : '/historial')}>{history.length < 2 ? 'Hacer el test' : 'Ir al historial'}</Button>}
        />
      </div>
    )

  // A = anterior, B = posterior
  const [older, newer] = A.completedAt <= B.completedAt ? [A, B] : [B, A]
  const labelA = formatShortDate(older.completedAt)
  const labelB = formatShortDate(newer.completedAt)
  const deltas = DIMENSION_ORDER.map((d) => ({ d, a: older.scores[d], b: newer.scores[d], delta: newer.scores[d] - older.scores[d] }))
  const ups = deltas.filter((x) => x.delta >= SIGNIFICANT).sort((x, y) => y.delta - x.delta)
  const downs = deltas.filter((x) => x.delta <= -SIGNIFICANT).sort((x, y) => x.delta - y.delta)
  const stable = deltas.length - ups.length - downs.length
  const days = Math.round((Date.parse(newer.completedAt) - Date.parse(older.completedAt)) / 86400000)

  return (
    <div className="pt-8 sm:pt-12">
      <button onClick={() => navigate('/historial')} className="inline-flex items-center gap-1.5 rounded-lg text-sm text-ink-3 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> Historial
      </button>
      <div className="anim-fade-up mt-4">
        <p className="text-xs font-semibold tracking-[0.08em] text-accent uppercase">Comparativa</p>
        <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {formatDate(older.completedAt)} <span className="text-ink-3">→</span> {formatDate(newer.completedAt)}
        </h1>
        <p className="mt-2 text-sm text-ink-2">
          {days === 0 ? 'Ambas evaluaciones se hicieron el mismo día.' : `${days} ${days === 1 ? 'día' : 'días'} entre ambas evaluaciones.`} Perfil: «{older.summary.profileTitle}» → «
          {newer.summary.profileTitle}».
        </p>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Aumentos notables', value: ups.length, icon: ArrowUpRight, note: `≥ ${SIGNIFICANT} puntos` },
          { label: 'Sin cambios relevantes', value: stable, icon: Minus, note: `menos de ${SIGNIFICANT} puntos` },
          { label: 'Descensos notables', value: downs.length, icon: ArrowDownRight, note: `≥ ${SIGNIFICANT} puntos` },
        ].map((s) => (
          <Card key={s.label} className="p-5">
            <div className="flex items-center justify-between text-ink-3">
              <p className="text-xs font-medium">{s.label}</p>
              <s.icon className="size-4" aria-hidden />
            </div>
            <p className="tabular mt-2 text-3xl font-semibold tracking-tight text-ink">{s.value}</p>
            <p className="mt-0.5 text-xs text-ink-3">{s.note}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-ink">Radar superpuesto</h2>
          <ScoresRadar
            series={[
              { key: 'a', label: labelA, scores: older.scores, color: 'var(--s2)' },
              { key: 'b', label: labelB, scores: newer.scores, color: 'var(--s1)' },
            ]}
          />
        </Card>
        <Card className="p-5 sm:p-6">
          <h2 className="mb-3 text-sm font-semibold text-ink">Puntuaciones por dimensión</h2>
          <CompareBars a={older.scores} b={newer.scores} labelA={labelA} labelB={labelB} />
          <DataTable
            caption="Comparativa de puntuaciones"
            columns={['Dimensión', labelA, labelB, 'Cambio']}
            rows={deltas.map((x) => [DIMENSIONS[x.d].name, x.a, x.b, signed(x.delta)])}
          />
        </Card>
      </div>

      <section className="mt-12" aria-labelledby="t-cambios">
        <SectionTitle
          id="t-cambios"
          eyebrow="Cambios"
          title="Dimensión a dimensión"
          description={`Se destacan los cambios de ${SIGNIFICANT} puntos o más. Las diferencias menores pueden deberse a variaciones normales en la forma de responder y no indican necesariamente un cambio real.`}
        />
        <Card className="divide-y divide-line">
          {deltas.map((x) => {
            const big = Math.abs(x.delta) >= SIGNIFICANT
            const Icon = x.delta > 0 ? ArrowUpRight : x.delta < 0 ? ArrowDownRight : Minus
            const la = levelFor(x.a).label
            const lb = levelFor(x.b).label
            return (
              <div key={x.d} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <DimensionIcon id={x.d} tile />
                <div className="min-w-40 flex-1">
                  <p className="text-sm font-medium text-ink">{DIMENSIONS[x.d].name}</p>
                  <p className="text-xs text-ink-3">{la === lb ? `Nivel ${la.toLowerCase()} en ambas` : `${la} → ${lb}`}</p>
                </div>
                <div className="tabular flex items-center gap-3 text-sm text-ink-2">
                  <span>{x.a}</span>
                  <span className="text-ink-3">→</span>
                  <span className="font-semibold text-ink">{x.b}</span>
                </div>
                <span
                  className={`tabular inline-flex w-20 items-center justify-end gap-1 text-sm font-semibold ${
                    big ? 'text-ink' : 'text-ink-3'
                  }`}
                >
                  <Icon className={`size-4 ${big ? (x.delta > 0 ? 'text-s1' : 'text-s2') : ''}`} aria-hidden />
                  {signed(x.delta)}
                </span>
              </div>
            )
          })}
        </Card>
      </section>

      <div className="mt-8 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => navigate(`/resultados/${older.id}`)}>
          Ver informe del {labelA}
        </Button>
        <Button variant="secondary" onClick={() => navigate(`/resultados/${newer.id}`)}>
          Ver informe del {labelB}
        </Button>
      </div>
    </div>
  )
}
