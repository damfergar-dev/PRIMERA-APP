import type { ReactNode } from 'react'
import { ClipboardList, History, House, Monitor, Moon, Settings, Sun } from 'lucide-react'
import { navigate, useRoute } from '../lib/router'
import { useStore } from '../lib/store'
import type { ThemePreference } from '../lib/types'

const NAV = [
  { to: '/', label: 'Inicio', icon: House, match: (p: string) => p === '/' },
  { to: '/test', label: 'Test', icon: ClipboardList, match: (p: string) => p.startsWith('/test') },
  { to: '/historial', label: 'Historial', icon: History, match: (p: string) => p.startsWith('/historial') || p.startsWith('/comparar') || p.startsWith('/resultados') },
  { to: '/ajustes', label: 'Ajustes', icon: Settings, match: (p: string) => p.startsWith('/ajustes') || p.startsWith('/metodologia') },
]

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
        <rect width="32" height="32" rx="9" className="fill-accent" />
        <circle cx="16" cy="16" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-accent-ink opacity-50" />
        <path d="M16 7.5a8.5 8.5 0 0 1 8.5 8.5H16z" className="fill-accent-ink" />
        <circle cx="16" cy="16" r="2" className="fill-accent-ink" />
      </svg>
      <span className="text-[15px] font-semibold tracking-tight text-ink">
        Personalidad <span className="text-accent">360</span>
      </span>
    </span>
  )
}

function ThemeSwitch() {
  const { settings, updateSettings } = useStore()
  const order: ThemePreference[] = ['light', 'dark', 'system']
  const next = order[(order.indexOf(settings.theme) + 1) % 3]
  const Icon = settings.theme === 'light' ? Sun : settings.theme === 'dark' ? Moon : Monitor
  const label = { light: 'claro', dark: 'oscuro', system: 'del sistema' }
  return (
    <button
      onClick={() => updateSettings({ theme: next })}
      className="inline-flex size-9 items-center justify-center rounded-lg text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
      aria-label={`Tema ${label[settings.theme]}. Cambiar a tema ${label[next]}`}
      title={`Tema ${label[settings.theme]}`}
    >
      <Icon className="size-[18px]" />
    </button>
  )
}

export function Layout({ children }: { children: ReactNode }) {
  const { path } = useRoute()
  const inTest = path.startsWith('/test')
  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2 focus:text-sm">
        Saltar al contenido
      </a>
      <header className="no-print sticky top-0 z-40 border-b border-line/80 bg-canvas/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <button onClick={() => navigate('/')} className="rounded-lg" aria-label="Personalidad 360, ir al inicio">
            <Logo />
          </button>
          <nav className="hidden items-center gap-1 sm:flex" aria-label="Principal">
            {NAV.map((n) => {
              const active = n.match(path)
              return (
                <button
                  key={n.to}
                  onClick={() => navigate(n.to)}
                  aria-current={active ? 'page' : undefined}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    active ? 'bg-surface text-ink shadow-card ring-1 ring-line' : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  {n.label}
                </button>
              )
            })}
            <span className="mx-1 h-5 w-px bg-line" aria-hidden />
            <ThemeSwitch />
          </nav>
          <div className="sm:hidden">
            <ThemeSwitch />
          </div>
        </div>
      </header>

      <main id="main" className={`mx-auto max-w-6xl px-4 sm:px-6 ${inTest ? 'pb-10' : 'pb-28 sm:pb-16'}`}>
        {children}
      </main>

      {!inTest && (
        <footer className="no-print mx-auto hidden max-w-6xl border-t border-line px-6 py-8 text-xs text-ink-3 sm:flex sm:items-center sm:justify-between">
          <span>Personalidad 360 · Tus datos se guardan solo en este dispositivo.</span>
          <button onClick={() => navigate('/metodologia')} className="hover:text-ink">
            Metodología y privacidad
          </button>
        </footer>
      )}

      {/* Barra inferior en móvil (oculta durante el cuestionario para no distraer) */}
      {!inTest && (
      <nav
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl sm:hidden"
        aria-label="Principal"
      >
        <div className="grid grid-cols-4">
          {NAV.map((n) => {
            const active = n.match(path)
            const Icon = n.icon
            return (
              <button
                key={n.to}
                onClick={() => navigate(n.to)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${active ? 'text-accent' : 'text-ink-3'}`}
              >
                <Icon className="size-5" aria-hidden />
                {n.label}
              </button>
            )
          })}
        </div>
      </nav>
      )}
    </div>
  )
}
