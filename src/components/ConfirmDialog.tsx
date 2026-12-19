import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { AlertTriangle, HelpCircle } from 'lucide-react'
import { Button } from './ui'

interface ConfirmOptions {
  title: string
  message: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'danger' | 'default'
  /** Si se indica, el usuario debe escribir este texto para confirmar. */
  typeToConfirm?: string
}

type Pending = ConfirmOptions & { resolve: (v: boolean) => void }

const Ctx = createContext<((o: ConfirmOptions) => Promise<boolean>) | null>(null)

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null)
  const confirm = useCallback(
    (o: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setPending({ ...o, resolve })
      }),
    [],
  )
  const close = (v: boolean) => {
    pending?.resolve(v)
    setPending(null)
  }
  return (
    <Ctx.Provider value={confirm}>
      {children}
      {pending && <Dialog {...pending} onClose={close} />}
    </Ctx.Provider>
  )
}

function Dialog({
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'default',
  typeToConfirm,
  onClose,
}: ConfirmOptions & { onClose: (v: boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [typed, setTyped] = useState('')
  const canConfirm = !typeToConfirm || typed.trim().toUpperCase() === typeToConfirm.toUpperCase()

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    const el = ref.current
    const focusables = () =>
      Array.from(el?.querySelectorAll<HTMLElement>('button:not([disabled]), input') ?? [])
    ;(el?.querySelector('input') as HTMLElement | null)?.focus() ?? focusables()[0]?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose(false)
      }
      if (e.key === 'Tab') {
        const f = focusables()
        if (!f.length) return
        const first = f[0]
        const last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      prev?.focus?.()
    }
  }, [onClose])

  const Icon = tone === 'danger' ? AlertTriangle : HelpCircle
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-4 sm:items-center" role="presentation">
      <div className="anim-fade-in absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => onClose(false)} />
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-msg"
        className="anim-pop relative w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-pop"
      >
        <div className="flex gap-4">
          <div
            className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
              tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-accent-soft text-accent'
            }`}
          >
            <Icon className="size-5" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="confirm-title" className="text-base font-semibold text-ink">
              {title}
            </h2>
            <div id="confirm-msg" className="mt-1.5 text-sm leading-relaxed text-ink-2">
              {message}
            </div>
            {typeToConfirm && (
              <label className="mt-4 block text-sm text-ink-2">
                Escribe <strong className="font-semibold text-ink">{typeToConfirm}</strong> para confirmar
                <input
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && canConfirm && onClose(true)}
                  className="mt-1.5 w-full rounded-lg border border-line-strong bg-surface-2 px-3 py-2 text-ink outline-none focus:border-accent"
                  autoComplete="off"
                />
              </label>
            )}
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => onClose(false)}>
            {cancelLabel}
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} disabled={!canConfirm} onClick={() => onClose(true)}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}

export function useConfirm() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useConfirm fuera de ConfirmProvider')
  return c
}
