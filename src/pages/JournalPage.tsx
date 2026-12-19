import { useState } from 'react'
import { ArrowLeft, NotebookPen, Trash2 } from 'lucide-react'
import { DIMENSIONS } from '../data/dimensions'
import { JOURNAL_PROMPTS } from '../data/prompts'
import { DIMENSION_ORDER } from '../data/questions'
import { Button, Card, EmptyState } from '../components/ui'
import { useConfirm } from '../components/ConfirmDialog'
import { useToast } from '../components/Toast'
import { navigate } from '../lib/router'
import { useStore } from '../lib/store'
import { uid } from '../lib/storage'
import { weeklyPrompt } from '../lib/progress'
import { formatDateTime } from '../lib/format'
import type { DimensionId } from '../lib/types'

/** Editor del diario de reflexión: /diario/nuevo o /diario/ID */
export default function JournalPage({ id }: { id: string }) {
  const store = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const last = store.history[store.history.length - 1]
  const existing = id !== 'nuevo' ? store.journal.find((j) => j.id === id) : undefined
  const suggested = weeklyPrompt(last)

  const [dimension, setDimension] = useState<DimensionId>(existing?.dimension ?? suggested.dimension)
  const [prompt, setPrompt] = useState(existing?.prompt ?? suggested.prompt)
  const [text, setText] = useState(existing?.text ?? '')
  const [error, setError] = useState('')

  if (id !== 'nuevo' && !existing)
    return (
      <div className="mx-auto max-w-xl pt-16">
        <EmptyState
          icon={<NotebookPen className="size-5" />}
          title="No encontramos esta entrada"
          description="Puede que se haya eliminado."
          action={<Button onClick={() => navigate('/progreso')}>Ir a Mi progreso</Button>}
        />
      </div>
    )

  const changeDimension = (d: DimensionId) => {
    setDimension(d)
    if (!existing) setPrompt(JOURNAL_PROMPTS[d][0])
  }

  const save = () => {
    if (text.trim().length < 3) {
      setError('Escribe al menos unas palabras antes de guardar.')
      return
    }
    const now = new Date().toISOString()
    store.saveJournal({ id: existing?.id ?? uid(), createdAt: existing?.createdAt ?? now, updatedAt: now, dimension, prompt, text: text.trim().slice(0, 5000) })
    toast.show(existing ? 'Entrada actualizada.' : 'Entrada guardada en tu diario.')
    navigate('/progreso', { force: true })
  }

  const remove = async () => {
    if (!existing) return
    const ok = await confirm({ title: '¿Eliminar esta entrada?', message: 'La entrada del diario se eliminará de forma permanente.', confirmLabel: 'Eliminar', tone: 'danger' })
    if (!ok) return
    store.deleteJournal(existing.id)
    toast.show('Entrada eliminada.')
    navigate('/progreso', { force: true })
  }

  return (
    <div className="mx-auto max-w-2xl pt-8 sm:pt-12">
      <button onClick={() => navigate('/progreso')} className="inline-flex items-center gap-1.5 rounded-lg text-sm text-ink-3 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> Mi progreso
      </button>
      <p className="mt-4 text-xs font-semibold tracking-[0.08em] text-accent uppercase">Diario de reflexión</p>
      <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-ink">{existing ? 'Tu entrada' : 'Nueva entrada'}</h1>
      {existing && <p className="mt-2 text-sm text-ink-3">Escrita el {formatDateTime(existing.createdAt)}</p>}

      <Card className="mt-8 space-y-6 p-6 sm:p-8">
        <label className="block">
          <span className="text-sm font-semibold text-ink">Dimensión</span>
          <select
            value={dimension}
            onChange={(e) => changeDimension(e.target.value as DimensionId)}
            className="mt-2 h-10 w-full rounded-xl border border-line-strong bg-surface px-3 text-sm text-ink outline-none focus:border-accent"
          >
            {DIMENSION_ORDER.map((d) => (
              <option key={d} value={d}>
                {DIMENSIONS[d].name}
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend className="text-sm font-semibold text-ink">Pregunta para reflexionar</legend>
          <div className="mt-2 grid gap-2">
            {JOURNAL_PROMPTS[dimension].map((p) => (
              <label key={p} className={`flex cursor-pointer gap-3 rounded-xl border p-3 text-sm ${prompt === p ? 'border-accent bg-accent-soft text-ink' : 'border-line text-ink-2 hover:bg-surface-2'}`}>
                <input type="radio" name="prompt" checked={prompt === p} onChange={() => setPrompt(p)} className="mt-0.5 accent-[var(--accent)]" />
                {p}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block">
          <span className="text-sm font-semibold text-ink">Tu reflexión</span>
          <textarea
            value={text}
            onChange={(e) => (setText(e.target.value), setError(''))}
            rows={9}
            maxLength={5000}
            placeholder="Escribe con libertad. Solo tú puedes leerlo."
            className="mt-2 w-full resize-y rounded-xl border border-line-strong bg-surface-2 px-4 py-3 text-[15px] leading-relaxed text-ink outline-none placeholder:text-ink-3 focus:border-accent"
          />
          <span className="tabular mt-1 block text-right text-[11px] text-ink-3">{text.length}/5000</span>
        </label>
        {error && (
          <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          {existing ? (
            <Button variant="ghost" onClick={remove} icon={<Trash2 className="size-4" />} className="text-danger hover:text-danger">
              Eliminar
            </Button>
          ) : (
            <span />
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button variant="secondary" onClick={() => navigate('/progreso')}>
              Cancelar
            </Button>
            <Button onClick={save}>Guardar</Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
