import { forwardRef, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { levelFor } from '../lib/scoring'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft'
type Size = 'sm' | 'md' | 'lg'

const variants: Record<Variant, string> = {
  primary: 'bg-accent text-accent-ink hover:bg-accent-hover shadow-card',
  secondary: 'bg-surface text-ink border border-line-strong hover:bg-surface-2',
  ghost: 'text-ink-2 hover:text-ink hover:bg-surface-2',
  danger: 'bg-danger text-white hover:brightness-110 dark:text-[#1a0b08]',
  soft: 'bg-accent-soft text-accent-soft-ink hover:brightness-[0.97] dark:hover:brightness-125',
}
const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-[15px] gap-2 rounded-xl',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  icon?: ReactNode
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, icon, className = '', children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={`inline-flex select-none items-center justify-center font-medium whitespace-nowrap transition-all duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 ${variants[variant]} ${sizes[size]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  )
})

export function Card({ className = '', children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`rounded-2xl border border-line bg-surface shadow-card ${className}`} {...rest}>
      {children}
    </div>
  )
}

export function SectionTitle({ eyebrow, title, description, id, action }: { eyebrow?: string; title: string; description?: ReactNode; id?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="max-w-2xl">
        {eyebrow && <p className="mb-1.5 text-xs font-semibold tracking-[0.08em] text-accent uppercase">{eyebrow}</p>}
        <h2 id={id} className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
          {title}
        </h2>
        {description && <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function ScoreBar({ score, animate = true, size = 'md', color = 'var(--s1)', label }: { score: number; animate?: boolean; size?: 'sm' | 'md'; color?: string; label?: string }) {
  return (
    <div
      className={`relative w-full overflow-hidden rounded-full bg-track ${size === 'sm' ? 'h-1.5' : 'h-2'}`}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={score}
      aria-label={label}
    >
      <div className={`h-full rounded-full ${animate ? 'anim-grow' : ''}`} style={{ width: `${score}%`, background: color }} />
    </div>
  )
}

export function LevelBadge({ score }: { score: number }) {
  const l = levelFor(score)
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-0.5 text-xs font-medium text-ink-2">
      <LevelDots level={l.id} />
      {l.label}
    </span>
  )
}

const LEVEL_INDEX = { bajo: 1, medioBajo: 2, medio: 3, medioAlto: 4, alto: 5 } as const
export function LevelDots({ level }: { level: keyof typeof LEVEL_INDEX }) {
  const n = LEVEL_INDEX[level]
  return (
    <span className="inline-flex gap-[3px]" aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`size-1.5 rounded-full ${i <= n ? 'bg-accent' : 'bg-line-strong'}`} />
      ))}
    </span>
  )
}

export function EmptyState({ icon, title, description, action }: { icon: ReactNode; title: string; description: ReactNode; action?: ReactNode }) {
  return (
    <Card className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">{icon}</div>
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-2">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </Card>
  )
}

export function Toggle({ checked, onChange, label, description, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string; id: string }) {
  return (
    <div className="flex items-start justify-between gap-6 py-4">
      <div>
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
        </label>
        {description && <p className="mt-0.5 text-[13px] leading-relaxed text-ink-3">{description}</p>}
      </div>
      <button
        id={id}
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${checked ? 'bg-accent' : 'bg-line-strong'}`}
      >
        <span className={`inline-block size-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
      </button>
    </div>
  )
}

export function Disclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <p className={`leading-relaxed text-ink-3 ${compact ? 'text-xs' : 'text-[13px]'}`}>
      Personalidad 360 es una herramienta orientativa de autoconocimiento basada en tus propias respuestas. No es una prueba clínica ni
      un diagnóstico psicológico, y un cuestionario breve no puede describir por completo a una persona. Si atraviesas un momento
      difícil, consulta con un profesional de la salud.
    </p>
  )
}
