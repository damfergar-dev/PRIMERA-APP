import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

type Tone = 'success' | 'error' | 'info'
interface ToastItem {
  id: number
  message: string
  tone: Tone
}

const Ctx = createContext<{ show: (message: string, tone?: Tone) => void } | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const seq = useRef(0)

  const dismiss = (id: number) => setItems((l) => l.filter((t) => t.id !== id))
  const show = useCallback((message: string, tone: Tone = 'success') => {
    const id = ++seq.current
    setItems((l) => [...l.slice(-2), { id, message, tone }])
    setTimeout(() => dismiss(id), tone === 'error' ? 6000 : 3500)
  }, [])
  const value = useMemo(() => ({ show }), [show])

  return (
    <Ctx.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-6"
        role="status"
        aria-live="polite"
      >
        {items.map((t) => {
          const Icon = t.tone === 'error' ? AlertCircle : t.tone === 'info' ? Info : CheckCircle2
          return (
            <div
              key={t.id}
              className="anim-pop pointer-events-auto flex max-w-md items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink shadow-pop"
            >
              <Icon
                className={`size-4 shrink-0 ${t.tone === 'error' ? 'text-danger' : t.tone === 'info' ? 'text-accent' : 'text-success'}`}
                aria-hidden
              />
              <span>{t.message}</span>
              <button
                onClick={() => dismiss(t.id)}
                className="ml-1 rounded-md p-1 text-ink-3 hover:bg-surface-2 hover:text-ink"
                aria-label="Cerrar aviso"
              >
                <X className="size-3.5" />
              </button>
            </div>
          )
        })}
      </div>
    </Ctx.Provider>
  )
}

export function useToast() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useToast fuera de ToastProvider')
  return c
}
