import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Table2 } from 'lucide-react'
import { DIMENSIONS } from '../data/dimensions'
import { DIMENSION_ORDER } from '../data/questions'
import { levelFor } from '../lib/scoring'
import { formatShortDate, signed } from '../lib/format'
import type { Assessment, CheckIn, DimensionId, Pulse, Scores } from '../lib/types'

export const SHORT_NAMES: Record<DimensionId, string> = {
  disciplina: 'Disciplina',
  constancia: 'Constancia',
  inteligenciaEmocional: 'Int. emocional',
  sociabilidad: 'Sociabilidad',
  confianza: 'Confianza',
  ambicion: 'Ambición',
  creatividad: 'Creatividad',
  resiliencia: 'Resiliencia',
  organizacion: 'Organización',
  apertura: 'Apertura',
}

const axisTick = { fill: 'var(--ink-2)', fontSize: 12 }

function TooltipBox({ title, rows }: { title: string; rows: Array<{ color?: string; label: string; value: string }> }) {
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2.5 text-xs shadow-pop">
      <p className="mb-1.5 font-semibold text-ink">{title}</p>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2 py-0.5 text-ink-2">
          {r.color && <span className="size-2.5 rounded-full" style={{ background: r.color }} />}
          <span className="flex-1">{r.label}</span>
          <span className="tabular font-semibold text-ink">{r.value}</span>
        </div>
      ))}
    </div>
  )
}

export function Legend({ items }: { items: Array<{ color: string; label: string }> }) {
  return (
    <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-ink-2">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full" style={{ background: i.color }} aria-hidden />
          {i.label}
        </li>
      ))}
    </ul>
  )
}

/** Tabla accesible con los datos de un gráfico. */
export function DataTable({ caption, columns, rows }: { caption: string; columns: string[]; rows: Array<Array<string | number>> }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="mt-3">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex items-center gap-1.5 rounded-md text-xs font-medium text-ink-3 hover:text-ink">
        <Table2 className="size-3.5" aria-hidden /> {open ? 'Ocultar tabla' : 'Ver como tabla'}
      </button>
      {open && (
        <div className="anim-fade-in mt-2 overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">{caption}</caption>
            <thead className="bg-surface-2 text-ink-3">
              <tr>
                {columns.map((c) => (
                  <th key={c} scope="col" className="px-3 py-2 font-medium">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t border-line text-ink-2">
                  {r.map((c, j) =>
                    j === 0 ? (
                      <th key={j} scope="row" className="px-3 py-2 font-medium text-ink">
                        {c}
                      </th>
                    ) : (
                      <td key={j} className="tabular px-3 py-2">
                        {c}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Radar (una o dos series)
// ---------------------------------------------------------------------------
export function ScoresRadar({
  series,
  height = 340,
}: {
  series: Array<{ key: string; label: string; scores: Scores; color: string }>
  height?: number
}) {
  const data = DIMENSION_ORDER.map((d) => {
    const row: Record<string, string | number> = { dim: SHORT_NAMES[d], full: DIMENSIONS[d].name }
    series.forEach((s) => (row[s.key] = s.scores[d]))
    return row
  })
  const narrow = typeof window !== 'undefined' && window.innerWidth < 480
  return (
    <div>
      <div style={{ height: narrow ? height - 40 : height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={data} outerRadius={narrow ? '64%' : '76%'} margin={{ top: 8, right: 28, bottom: 8, left: 28 }}>
            <PolarGrid stroke="var(--grid)" />
            <PolarAngleAxis dataKey="dim" tick={{ fill: 'var(--ink-2)', fontSize: narrow ? 10 : 11.5 }} />
            <PolarRadiusAxis domain={[0, 100]} tickCount={5} angle={72} tick={{ fill: 'var(--ink-3)', fontSize: 9 }} axisLine={false} />
            {series.map((s) => (
              <Radar
                key={s.key}
                name={s.label}
                dataKey={s.key}
                stroke={s.color}
                strokeWidth={2}
                fill={s.color}
                fillOpacity={series.length > 1 ? 0.08 : 0.14}
                dot={{ r: 3.5, fill: s.color, stroke: 'var(--surface)', strokeWidth: 2 }}
                activeDot={{ r: 5, stroke: 'var(--surface)', strokeWidth: 2 }}
                isAnimationActive={!document.documentElement.classList.contains('reduce-motion')}
              />
            ))}
            <Tooltip
              cursor={false}
              content={({ active, payload }) =>
                active && payload?.length ? (
                  <TooltipBox
                    title={String(payload[0].payload.full)}
                    rows={payload.map((p) => ({ color: String(p.color), label: String(p.name), value: `${p.value} · ${levelFor(Number(p.value)).label}` }))}
                  />
                ) : null
              }
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
      {series.length > 1 && <Legend items={series.map((s) => ({ color: s.color, label: s.label }))} />}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Barras horizontales coloreadas por grupo (fortaleza / desarrollo / resto)
// ---------------------------------------------------------------------------
export function ScoreBars({ scores, strengths, growth }: { scores: Scores; strengths: DimensionId[]; growth: DimensionId[] }) {
  const sorted = [...DIMENSION_ORDER].sort((a, b) => scores[b] - scores[a] || DIMENSION_ORDER.indexOf(a) - DIMENSION_ORDER.indexOf(b))
  const group = (d: DimensionId) => (strengths.includes(d) ? 'Fortaleza' : growth.includes(d) ? 'Área de desarrollo' : 'Intermedia')
  const color = (d: DimensionId) => (strengths.includes(d) ? 'var(--s1)' : growth.includes(d) ? 'var(--s2)' : 'var(--s-neutral)')
  const data = sorted.map((d) => ({ id: d, name: SHORT_NAMES[d], full: DIMENSIONS[d].name, score: scores[d], group: group(d) }))
  const hasMiddle = data.some((d) => d.group === 'Intermedia')
  return (
    <div>
      <div style={{ height: data.length * 36 + 56 }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 20, right: 36, bottom: 4, left: 4 }} barCategoryGap={8}>
            <CartesianGrid horizontal={false} stroke="var(--grid)" />
            <XAxis type="number" domain={[0, 100]} ticks={[0, 20, 40, 60, 80, 100]} tick={axisTick} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="name" width={112} tick={axisTick} axisLine={false} tickLine={false} />
            <ReferenceLine x={50} stroke="var(--ink-3)" strokeDasharray="6 4" strokeWidth={1.5} label={{ value: 'Punto medio 50', position: 'top', fill: 'var(--ink-3)', fontSize: 10 }} />
            <Tooltip
              cursor={{ fill: 'var(--surface-2)' }}
              content={({ active, payload }) =>
                active && payload?.length ? (
                  <TooltipBox
                    title={String(payload[0].payload.full)}
                    rows={[
                      { label: 'Puntuación', value: String(payload[0].payload.score) },
                      { label: 'Nivel', value: levelFor(Number(payload[0].payload.score)).label },
                      { label: 'Grupo', value: String(payload[0].payload.group) },
                    ]}
                  />
                ) : null
              }
            />
            <Bar dataKey="score" radius={[0, 4, 4, 0]} maxBarSize={20} isAnimationActive={!document.documentElement.classList.contains('reduce-motion')}>
              {data.map((d) => (
                <Cell key={d.id} fill={color(d.id)} />
              ))}
              <LabelList dataKey="score" position="right" offset={8} fill="var(--ink)" fontSize={12} fontWeight={600} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <Legend
        items={[
          { color: 'var(--s1)', label: 'Fortalezas (5 más altas)' },
          { color: 'var(--s2)', label: 'Áreas de desarrollo (3 más bajas)' },
          ...(hasMiddle ? [{ color: 'var(--s-neutral)', label: 'Intermedias' }] : []),
        ]}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Comparativa fortalezas vs. áreas de desarrollo (barras divergentes desde 50)
// ---------------------------------------------------------------------------
export function StrengthGrowthChart({ scores, strengths, growth }: { scores: Scores; strengths: DimensionId[]; growth: DimensionId[] }) {
  const data = [
    ...strengths.map((d) => ({ id: d, name: SHORT_NAMES[d], full: DIMENSIONS[d].name, score: scores[d], kind: 'Fortaleza' })),
    ...growth.map((d) => ({ id: d, name: SHORT_NAMES[d], full: DIMENSIONS[d].name, score: scores[d], kind: 'Área de desarrollo' })),
  ]
  return (
    <div>
      <div style={{ height: 300 }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 8, bottom: 4, left: -16 }} barCategoryGap="22%">
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="name" tick={{ fill: 'var(--ink-2)', fontSize: 11 }} axisLine={false} tickLine={false} interval={0} angle={-30} textAnchor="end" height={64} />
            <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={axisTick} axisLine={false} tickLine={false} />
            <Tooltip
              cursor={{ fill: 'var(--surface-2)' }}
              content={({ active, payload }) =>
                active && payload?.length ? (
                  <TooltipBox
                    title={String(payload[0].payload.full)}
                    rows={[
                      { label: String(payload[0].payload.kind), value: String(payload[0].payload.score) },
                      { label: 'Nivel', value: levelFor(Number(payload[0].payload.score)).label },
                    ]}
                  />
                ) : null
              }
            />
            <Bar dataKey="score" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={!document.documentElement.classList.contains('reduce-motion')}>
              {data.map((d) => (
                <Cell key={d.id} fill={d.kind === 'Fortaleza' ? 'var(--s1)' : 'var(--s2)'} />
              ))}
              <LabelList dataKey="score" position="top" fill="var(--ink)" fontSize={11} fontWeight={600} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <Legend
        items={[
          { color: 'var(--s1)', label: 'Fortalezas' },
          { color: 'var(--s2)', label: 'Áreas de desarrollo' },
        ]}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Comparativa de dos evaluaciones (barras agrupadas)
// ---------------------------------------------------------------------------
export function CompareBars({ a, b, labelA, labelB }: { a: Scores; b: Scores; labelA: string; labelB: string }) {
  const data = DIMENSION_ORDER.map((d) => ({ name: SHORT_NAMES[d], full: DIMENSIONS[d].name, a: a[d], b: b[d], delta: b[d] - a[d] }))
  return (
    <div>
      <div style={{ height: data.length * 44 + 40 }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 32, bottom: 4, left: 4 }} barGap={2} barCategoryGap={10}>
            <CartesianGrid horizontal={false} stroke="var(--grid)" />
            <XAxis type="number" domain={[0, 100]} ticks={[0, 20, 40, 60, 80, 100]} tick={axisTick} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="name" width={112} tick={axisTick} axisLine={false} tickLine={false} />
            <Tooltip
              cursor={{ fill: 'var(--surface-2)' }}
              content={({ active, payload }) =>
                active && payload?.length ? (
                  <TooltipBox
                    title={String(payload[0].payload.full)}
                    rows={[
                      { color: 'var(--s2)', label: labelA, value: String(payload[0].payload.a) },
                      { color: 'var(--s1)', label: labelB, value: String(payload[0].payload.b) },
                      { label: 'Cambio', value: signed(Number(payload[0].payload.delta)) },
                    ]}
                  />
                ) : null
              }
            />
            <Bar dataKey="a" name={labelA} fill="var(--s2)" radius={[0, 4, 4, 0]} maxBarSize={12} />
            <Bar dataKey="b" name={labelB} fill="var(--s1)" radius={[0, 4, 4, 0]} maxBarSize={12} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <Legend
        items={[
          { color: 'var(--s2)', label: labelA },
          { color: 'var(--s1)', label: labelB },
        ]}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Evolución: pequeños múltiplos (una línea por dimensión)
// ---------------------------------------------------------------------------
export function EvolutionGrid({ history }: { history: Assessment[] }) {
  const data = history.map((h, i) => ({ i, date: formatShortDate(h.completedAt), ...h.scores }))
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {DIMENSION_ORDER.map((d) => {
        const first = history[0].scores[d]
        const last = history[history.length - 1].scores[d]
        const delta = last - first
        return (
          <div key={d} className="rounded-xl border border-line bg-surface-2/60 p-3">
            <div className="flex items-baseline justify-between gap-2">
              <p className="truncate text-xs font-medium text-ink-2">{DIMENSIONS[d].name}</p>
              <span className="tabular text-xs font-semibold text-ink">{last}</span>
            </div>
            <p className={`tabular mt-0.5 text-[11px] ${delta === 0 ? 'text-ink-3' : 'text-ink-2'}`}>
              {history.length > 1 ? `${signed(delta)} desde la primera` : 'Una sola evaluación'}
            </p>
            <div className="mt-2 h-20">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: 6 }}>
                  <YAxis domain={[0, 100]} hide />
                  <XAxis dataKey="date" hide />
                  <ReferenceLine y={50} stroke="var(--grid)" />
                  <Tooltip
                    cursor={{ stroke: 'var(--line-strong)' }}
                    content={({ active, payload }) =>
                      active && payload?.length ? (
                        <TooltipBox title={String(payload[0].payload.date)} rows={[{ color: 'var(--s1)', label: SHORT_NAMES[d], value: String(payload[0].value) }]} />
                      ) : null
                    }
                  />
                  <Line
                    type="monotone"
                    dataKey={d}
                    stroke="var(--s1)"
                    strokeWidth={2}
                    dot={{ r: 3.5, fill: 'var(--s1)', stroke: 'var(--surface)', strokeWidth: 2 }}
                    activeDot={{ r: 5 }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** Evolución detallada de una dimensión: tests completos (línea) y mini-tests de seguimiento (puntos). */
export function EvolutionDetail({ history, pulses = [], dimension }: { history: Assessment[]; pulses?: Pulse[]; dimension: DimensionId }) {
  const points = [
    ...history.map((h) => ({ t: h.completedAt, full: h.scores[dimension] as number | null, pulse: null as number | null })),
    ...pulses.filter((p) => p.dimension === dimension).map((p) => ({ t: p.completedAt, full: null as number | null, pulse: p.score as number | null })),
  ].sort((a, b) => a.t.localeCompare(b.t))
  const data = points.map((p) => ({ ...p, date: formatShortDate(p.t) }))
  const hasPulses = data.some((d) => d.pulse !== null)
  return (
    <div>
      <div style={{ height: 260 }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 16, right: 24, bottom: 4, left: -16 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="date" tick={axisTick} axisLine={false} tickLine={false} padding={{ left: 16, right: 16 }} />
            <YAxis domain={[0, 100]} ticks={[0, 20, 40, 60, 80, 100]} tick={axisTick} axisLine={false} tickLine={false} />
            <Tooltip
              cursor={{ stroke: 'var(--line-strong)' }}
              content={({ active, payload }) =>
                active && payload?.length ? (
                  <TooltipBox
                    title={String(payload[0].payload.date)}
                    rows={payload
                      .filter((p) => p.value !== null && p.value !== undefined)
                      .map((p) => ({ color: String(p.color), label: String(p.name), value: `${p.value} · ${levelFor(Number(p.value)).label}` }))}
                  />
                ) : null
              }
            />
            <Line name="Test completo" type="monotone" dataKey="full" connectNulls stroke="var(--s1)" strokeWidth={2} dot={{ r: 4, fill: 'var(--s1)', stroke: 'var(--surface)', strokeWidth: 2 }} activeDot={{ r: 6 }}>
              <LabelList dataKey="full" position="top" fill="var(--ink)" fontSize={11} fontWeight={600} />
            </Line>
            {hasPulses && (
              <Line name="Mini-test" type="monotone" dataKey="pulse" stroke="transparent" dot={{ r: 5, fill: 'var(--s2)', stroke: 'var(--surface)', strokeWidth: 2 }} activeDot={{ r: 6, fill: 'var(--s2)' }} isAnimationActive={false} />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {hasPulses && (
        <Legend
          items={[
            { color: 'var(--s1)', label: 'Test completo' },
            { color: 'var(--s2)', label: 'Mini-test de seguimiento' },
          ]}
        />
      )}
    </div>
  )
}

/** Estado de ánimo y energía (escala 1–5) de los últimos días con check-in. */
export function MoodEnergyChart({ checkins, days = 30, height = 220 }: { checkins: CheckIn[]; days?: number; height?: number }) {
  const today = new Date()
  const rows: Array<{ date: string; label: string; mood: number | null; energy: number | null }> = []
  const map = new Map(checkins.map((c) => [c.date, c]))
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const c = map.get(key)
    rows.push({ date: key, label: d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }), mood: c?.mood ?? null, energy: c?.energy ?? null })
  }
  const labels = ['', 'Muy bajo', 'Bajo', 'Normal', 'Bueno', 'Muy bueno']
  return (
    <div>
      <div style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 10, right: 12, bottom: 0, left: -28 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="label" tick={{ fill: 'var(--ink-3)', fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={24} />
            <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fill: 'var(--ink-3)', fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip
              cursor={{ stroke: 'var(--line-strong)' }}
              content={({ active, payload }) =>
                active && payload?.length ? (
                  <TooltipBox
                    title={String(payload[0].payload.label)}
                    rows={
                      payload.filter((p) => p.value != null).length
                        ? payload.filter((p) => p.value != null).map((p) => ({ color: String(p.color), label: String(p.name), value: labels[Number(p.value)] }))
                        : [{ label: 'Sin registro', value: '—' }]
                    }
                  />
                ) : null
              }
            />
            <Line name="Ánimo" type="monotone" dataKey="mood" connectNulls stroke="var(--s1)" strokeWidth={2} dot={{ r: 3, fill: 'var(--s1)', stroke: 'var(--surface)', strokeWidth: 1.5 }} isAnimationActive={false} />
            <Line name="Energía" type="monotone" dataKey="energy" connectNulls stroke="var(--s2)" strokeWidth={2} dot={{ r: 3, fill: 'var(--s2)', stroke: 'var(--surface)', strokeWidth: 1.5 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <Legend
        items={[
          { color: 'var(--s1)', label: 'Estado de ánimo' },
          { color: 'var(--s2)', label: 'Energía' },
        ]}
      />
    </div>
  )
}
