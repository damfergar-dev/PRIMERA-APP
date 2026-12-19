import { useMemo, useState } from 'react'
import { ArrowRight, ClipboardList, Download, FileJson, FileText, GitCompare, History, LineChart, Trash2 } from 'lucide-react'
import { DIMENSIONS } from '../data/dimensions'
import { DIMENSION_ORDER } from '../data/questions'
import { Button, Card, EmptyState, SectionTitle } from '../components/ui'
import { DataTable, EvolutionDetail, EvolutionGrid, SHORT_NAMES } from '../components/Charts'
import { useConfirm } from '../components/ConfirmDialog'
import { useToast } from '../components/Toast'
import { navigate } from '../lib/router'
import { useStore } from '../lib/store'
import { buildExport } from '../lib/storage'
import { useDownload } from '../components/useDownload'
import { fileDate, formatDate, formatDateTime, formatShortDate, signed } from '../lib/format'
import type { DimensionId } from '../lib/types'

export default function HistoryPage() {
  const { history, deleteAssessment, clearHistory, settings, draft, pulses, checkins, journal } = useStore()
  const confirm = useConfirm()
  const toast = useToast()
  const [selected, setSelected] = useState<string[]>([])
  const [dim, setDim] = useState<DimensionId>('disciplina')
  const download = useDownload()
  const desc = useMemo(() => [...history].reverse(), [history])

  if (history.length === 0)
    return (
      <div className="mx-auto max-w-xl pt-16">
        <EmptyState
          icon={<History className="size-5" />}
          title="Todavía no hay evaluaciones"
          description={
            draft && Object.keys(draft.answers).length > 0
              ? 'Tienes un test a medias. Complétalo para ver aquí tus resultados y empezar a seguir tu evolución.'
              : 'Cuando completes tu primer test, tus resultados aparecerán aquí. Cada nueva evaluación se añade al historial sin sustituir las anteriores.'
          }
          action={
            <Button onClick={() => navigate('/test')} icon={<ClipboardList className="size-4" />}>
              {draft && Object.keys(draft.answers).length > 0 ? 'Continuar el test' : 'Hacer el test'}
            </Button>
          }
        />
      </div>
    )

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id].slice(-2)))

  const compare = () => {
    const [a, b] = [...selected].sort(
      (x, y) => history.findIndex((h) => h.id === x) - history.findIndex((h) => h.id === y),
    )
    navigate(`/comparar?a=${a}&b=${b}`)
  }

  const remove = async (id: string) => {
    const a = history.find((h) => h.id === id)!
    const ok = await confirm({
      title: '¿Eliminar esta evaluación?',
      message: `Se eliminará la evaluación del ${formatDateTime(a.completedAt)}. Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar',
      tone: 'danger',
    })
    if (!ok) return
    deleteAssessment(id)
    setSelected((s) => s.filter((x) => x !== id))
    toast.show('Evaluación eliminada.')
  }

  const removeAll = async () => {
    const ok = await confirm({
      title: '¿Eliminar todo el historial?',
      message: `Se eliminarán las ${history.length} evaluaciones guardadas en este dispositivo. Te recomendamos exportar una copia antes. Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar historial',
      tone: 'danger',
      typeToConfirm: 'ELIMINAR',
    })
    if (!ok) return
    clearHistory()
    setSelected([])
    toast.show('Historial eliminado.')
  }

  const exportAll = () => {
    download(`personalidad-360-historial-${fileDate(new Date().toISOString())}.json`, JSON.stringify(buildExport(history, settings, { checkins, journal, pulses }), null, 2), 'Historial exportado en JSON.')
  }

  const first = history[0]
  const last = history[history.length - 1]

  return (
    <div className="pt-8 sm:pt-12">
      <div className="anim-fade-up flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.08em] text-accent uppercase">Historial</p>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Tu evolución</h1>
          <p className="mt-2 text-sm text-ink-2">
            {history.length} {history.length === 1 ? 'evaluación' : 'evaluaciones'}
            {history.length > 1 && ` · desde el ${formatDate(first.completedAt)}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={exportAll} icon={<Download className="size-4" />}>
            Exportar todo
          </Button>
          <Button onClick={() => navigate('/test')} icon={<ClipboardList className="size-4" />}>
            {draft && Object.keys(draft.answers).length > 0 ? 'Continuar test' : 'Nuevo test'}
          </Button>
        </div>
      </div>

      {/* Evolución */}
      <section className="mt-10" aria-labelledby="t-evo">
        <SectionTitle
          id="t-evo"
          eyebrow="Gráficos de evolución"
          title="Cambios en cada dimensión"
          description={
            history.length > 1
              ? `Comparando tu primera evaluación (${formatShortDate(first.completedAt)}) con la más reciente (${formatShortDate(last.completedAt)}). Diferencias de menos de 10 puntos pueden deberse a variaciones normales al responder.`
              : 'Con una sola evaluación aún no hay evolución que mostrar. Repite el test dentro de unas semanas para ver cómo cambian tus resultados.'
          }
        />
        <EvolutionGrid history={history} />

        {history.length > 1 && (
          <Card className="mt-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <LineChart className="size-4 text-accent" aria-hidden /> Evolución detallada
              </h3>
              <label className="flex items-center gap-2 text-sm text-ink-2">
                <span className="sr-only sm:not-sr-only">Dimensión</span>
                <select
                  value={dim}
                  onChange={(e) => setDim(e.target.value as DimensionId)}
                  className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink outline-none focus:border-accent"
                >
                  {DIMENSION_ORDER.map((d) => (
                    <option key={d} value={d}>
                      {DIMENSIONS[d].name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="mt-4">
              <EvolutionDetail history={history} pulses={pulses} dimension={dim} />
            </div>
            <DataTable
              caption="Puntuaciones por evaluación"
              columns={['Fecha', ...DIMENSION_ORDER.map((d) => SHORT_NAMES[d])]}
              rows={history.map((h) => [formatShortDate(h.completedAt), ...DIMENSION_ORDER.map((d) => h.scores[d])])}
            />
          </Card>
        )}
      </section>

      {/* Lista */}
      <section className="mt-14" aria-labelledby="t-list">
        <SectionTitle
          id="t-list"
          eyebrow="Evaluaciones"
          title="Pruebas anteriores"
          description={history.length > 1 ? 'Selecciona dos evaluaciones para compararlas.' : undefined}
          action={
            history.length > 1 ? (
              <Button onClick={compare} disabled={selected.length !== 2} icon={<GitCompare className="size-4" />}>
                Comparar {selected.length}/2
              </Button>
            ) : undefined
          }
        />
        <div className="grid gap-3">
          {desc.map((a, i) => {
            const isSel = selected.includes(a.id)
            const prev = history[history.length - 2 - i]
            return (
              <Card key={a.id} className={`p-4 transition-shadow sm:p-5 ${isSel ? 'ring-2 ring-accent' : ''}`}>
                <div className="flex flex-wrap items-center gap-4">
                  {history.length > 1 && (
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={isSel}
                        onChange={() => toggle(a.id)}
                        className="size-4 accent-[var(--accent)]"
                        aria-label={`Seleccionar evaluación del ${formatDate(a.completedAt)} para comparar`}
                      />
                    </label>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[15px] font-semibold text-ink">{formatDateTime(a.completedAt)}</p>
                      {i === 0 && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent-soft-ink">Más reciente</span>}
                    </div>
                    <p className="mt-0.5 text-sm text-ink-2">{a.summary.profileTitle}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {a.summary.strengths.slice(0, 3).map((d) => (
                        <span key={d} className="tabular rounded-full border border-line bg-surface-2 px-2 py-0.5 text-xs text-ink-2">
                          {SHORT_NAMES[d]} {a.scores[d]}
                          {prev && <span className="ml-1 text-ink-3">({signed(a.scores[d] - prev.scores[d])})</span>}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button size="sm" onClick={() => navigate(`/resultados/${a.id}`)} icon={<FileText className="size-3.5" />}>
                      Ver informe
                    </Button>
                    {prev && (
                      <Button size="sm" variant="secondary" onClick={() => navigate(`/comparar?a=${prev.id}&b=${a.id}`)} icon={<GitCompare className="size-3.5" />}>
                        <span className="hidden md:inline">Con la anterior</span>
                        <span className="md:hidden">Comparar</span>
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => download(`personalidad-360-${fileDate(a.completedAt)}.json`, JSON.stringify(buildExport([a]), null, 2), 'Evaluación exportada en JSON.')}
                      aria-label="Exportar en JSON"
                      title="Exportar en JSON"
                    >
                      <FileJson className="size-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => remove(a.id)} aria-label="Eliminar evaluación" title="Eliminar">
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
        <div className="mt-6 flex justify-end">
          <Button variant="ghost" size="sm" onClick={removeAll} icon={<Trash2 className="size-3.5" />} className="text-danger hover:text-danger">
            Eliminar todo el historial
          </Button>
        </div>
      </section>

      {history.length === 1 && (
        <Card className="mt-10 flex flex-wrap items-center justify-between gap-4 bg-surface-2 p-5 shadow-none">
          <p className="text-sm text-ink-2">Para comparar evaluaciones necesitas al menos dos. Te recomendamos repetir el test dentro de 4 a 6 semanas.</p>
          <Button variant="secondary" onClick={() => navigate('/test')}>
            Repetir el test <ArrowRight className="size-4" />
          </Button>
        </Card>
      )}
    </div>
  )
}
