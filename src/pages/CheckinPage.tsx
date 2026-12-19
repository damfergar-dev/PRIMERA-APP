import { useMemo, useState } from 'react'
import { ArrowLeft, Check, Target } from 'lucide-react'
import { DIMENSIONS } from '../data/dimensions'
import { DIMENSION_ORDER } from '../data/questions'
import { Button, Card } from '../components/ui'
import { DimensionIcon } from '../components/DimensionIcon'
import { useToast } from '../components/Toast'
import { navigate } from '../lib/router'
import { useStore } from '../lib/store'
import { currentStreak, dailyChallenge, localDate, parseLocalDate, planStatus } from '../lib/progress'
import type { CheckIn, DimensionId, LikertValue } from '../lib/types'

const MOOD = ['Muy bajo', 'Bajo', 'Normal', 'Bueno', 'Muy bueno']
const ENERGY = ['Muy baja', 'Baja', 'Normal', 'Alta', 'Muy alta']

function Scale({ label, value, onChange, options, id }: { label: string; value: LikertValue | null; onChange: (v: LikertValue) => void; options: string[]; id: string }) {
  return (
    <fieldset>
      <legend id={id} className="text-sm font-semibold text-ink">
        {label}
      </legend>
      <div role="radiogroup" aria-labelledby={id} className="mt-3 grid grid-cols-5 gap-2">
        {options.map((o, i) => {
          const v = (i + 1) as LikertValue
          const sel = value === v
          return (
            <button
              key={o}
              type="button"
              role="radio"
              aria-checked={sel}
              onClick={() => onChange(v)}
              className={`flex flex-col items-center gap-2 rounded-xl border px-1 py-3 text-[11px] font-medium transition-all sm:text-xs ${
                sel ? 'border-accent bg-accent-soft text-ink ring-1 ring-accent' : 'border-line text-ink-2 hover:bg-surface-2'
              }`}
            >
              <span className="flex h-6 items-end gap-[3px]" aria-hidden>
                {[1, 2, 3, 4, 5].map((b) => (
                  <span key={b} className={`w-1.5 rounded-full ${b <= v ? (sel ? 'bg-accent' : 'bg-ink-3') : 'bg-line-strong'}`} style={{ height: `${8 + b * 3}px` }} />
                ))}
              </span>
              {o}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

export default function CheckinPage() {
  const store = useStore()
  const toast = useToast()
  const today = localDate()
  const existing = store.checkins.find((c) => c.date === today)
  const last = store.history[store.history.length - 1]
  const status = last ? planStatus(last) : null
  const challenge = last ? dailyChallenge(last, today) : null

  const [mood, setMood] = useState<LikertValue | null>(existing?.mood ?? null)
  const [energy, setEnergy] = useState<LikertValue | null>(existing?.energy ?? null)
  const [focus, setFocus] = useState<DimensionId | null>(existing?.focus ?? status?.focus ?? null)
  const [done, setDone] = useState(existing?.challengeDone ?? false)
  const [note, setNote] = useState(existing?.note ?? '')
  const [error, setError] = useState('')

  const streakAfter = useMemo(() => currentStreak([...store.checkins.filter((c) => c.date !== today), { date: today } as CheckIn], today), [store.checkins, today])

  const save = () => {
    if (mood === null || energy === null) {
      setError('Indica tu estado de ánimo y tu nivel de energía para guardar el check-in.')
      return
    }
    store.saveCheckin({ date: today, mood, energy, focus, challengeDone: done, note: note.trim().slice(0, 1000), updatedAt: new Date().toISOString() })
    toast.show(existing ? 'Check-in actualizado.' : `Check-in guardado · racha de ${streakAfter} ${streakAfter === 1 ? 'día' : 'días'}.`)
    navigate('/', { force: true })
  }

  return (
    <div className="mx-auto max-w-2xl pt-8 sm:pt-12">
      <button onClick={() => navigate('/')} className="inline-flex items-center gap-1.5 rounded-lg text-sm text-ink-3 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> Inicio
      </button>
      <p className="mt-4 text-xs font-semibold tracking-[0.08em] text-accent uppercase">Check-in diario</p>
      <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-ink">¿Cómo ha ido hoy?</h1>
      <p className="mt-2 text-sm text-ink-2">
        {parseLocalDate(today).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })} · Menos de un minuto. Te ayuda a ver cómo evolucionas
        día a día.
      </p>

      <Card className="mt-8 space-y-8 p-6 sm:p-8">
        <Scale id="mood" label="Estado de ánimo" value={mood} onChange={(v) => (setMood(v), setError(''))} options={MOOD} />
        <Scale id="energy" label="Energía" value={energy} onChange={(v) => (setEnergy(v), setError(''))} options={ENERGY} />

        {challenge && (
          <div className="rounded-xl border border-line p-4">
            <p className="flex items-center gap-2 text-xs font-semibold text-ink">
              <Target className="size-3.5 text-accent" aria-hidden /> Reto de hoy · {DIMENSIONS[challenge.dimension].name}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{challenge.text}</p>
            <label className="mt-3 inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
              <input type="checkbox" checked={done} onChange={(e) => setDone(e.target.checked)} className="peer sr-only" />
              <span
                className={`flex size-5 items-center justify-center rounded-md border-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-accent ${done ? 'border-success bg-success' : 'border-line-strong'}`}
                aria-hidden
              >
                {done && <Check className="size-3 text-white dark:text-black" strokeWidth={3} />}
              </span>
              Lo he hecho
            </label>
          </div>
        )}

        <fieldset>
          <legend className="text-sm font-semibold text-ink">
            ¿En qué dimensión has trabajado hoy? <span className="font-normal text-ink-3">(opcional)</span>
          </legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {DIMENSION_ORDER.map((d) => {
              const sel = focus === d
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={sel}
                  onClick={() => setFocus(sel ? null : d)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    sel ? 'border-accent bg-accent-soft text-accent-soft-ink' : 'border-line text-ink-2 hover:bg-surface-2'
                  }`}
                >
                  <DimensionIcon id={d} className="size-3.5" /> {DIMENSIONS[d].name}
                </button>
              )
            })}
          </div>
        </fieldset>

        <label className="block">
          <span className="text-sm font-semibold text-ink">
            Una nota para ti <span className="font-normal text-ink-3">(opcional)</span>
          </span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={1000}
            rows={3}
            placeholder="¿Qué ha pasado hoy? ¿Qué te ha ayudado?"
            className="mt-2 w-full resize-y rounded-xl border border-line-strong bg-surface-2 px-3.5 py-3 text-sm text-ink outline-none placeholder:text-ink-3 focus:border-accent"
          />
          <span className="tabular mt-1 block text-right text-[11px] text-ink-3">{note.length}/1000</span>
        </label>

        {error && (
          <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => navigate('/')}>
            Cancelar
          </Button>
          <Button onClick={save}>{existing ? 'Actualizar check-in' : 'Guardar check-in'}</Button>
        </div>
      </Card>
    </div>
  )
}
