import { CalendarCheck, Compass, HeartHandshake, Lightbulb, Mountain, ShieldCheck, Sprout, Target, TrendingUp, Users, type LucideIcon } from 'lucide-react'
import type { DimensionId } from '../lib/types'

export const DIMENSION_ICONS: Record<DimensionId, LucideIcon> = {
  disciplina: Target,
  constancia: Mountain,
  inteligenciaEmocional: HeartHandshake,
  sociabilidad: Users,
  confianza: ShieldCheck,
  ambicion: TrendingUp,
  creatividad: Lightbulb,
  resiliencia: Sprout,
  organizacion: CalendarCheck,
  apertura: Compass,
}

export function DimensionIcon({ id, className = 'size-4', tile = false }: { id: DimensionId; className?: string; tile?: boolean }) {
  const Icon = DIMENSION_ICONS[id]
  if (!tile) return <Icon className={className} aria-hidden />
  return (
    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
      <Icon className={className} aria-hidden />
    </span>
  )
}
