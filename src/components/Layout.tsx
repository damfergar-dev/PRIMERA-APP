import type { ReactNode } from 'react'
import { Activity, ClipboardList, History, House, LogIn, Monitor, Moon, Settings, Sun } from 'lucide-react'
import { navigate, useRoute } from '../lib/router'
import { useStore } from '../lib/store'
import type { ThemePreference } from '../lib/types'

const NAV = [
  { to: '/', label: 'Inicio', icon: House, match: (p: string) => p === '/' },
  { to: '/test', label: 'Test', icon: ClipboardList, match: (p: string) => p.startsWith('/test') },
  { to: '/progreso', label: 'Progreso', icon: Activity, match: (p: string) => ['/progreso', '/checkin', '/diario', '/seguimiento'].some((x) => p.startsWith(x)) },
  { to: '/historial', label: 'Historial', icon: History, match: (p: string) => p.startsWith('/historial') || p.startsWith('/comparar') || p.startsWith('/resultados') },
  { to: '/ajustes', label: 'Ajustes', icon: Settings, match: (p: string) => p.startsWith('/ajustes') || p.startsWith('/metodologia') || p.startsWith('/cuenta') },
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

function AccountButton() {
  const { cloudEnabled, user, authReady, settings } = useStore()
  if (!cloudEnabled || !authReady) return null
  if (!user)
    return (
      <button
        onClick={() => navigate('/cuenta')}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover"
      >
        <LogIn className="size-4" aria-hidden /> <span className="hidden sm:inline">Entrar</span>
      </button>
    )
  const initial = (settings.name || user.displayName || user.email || '?').trim().slice(0, 1).toUpperCase()
  return (
    <button
      onClick={() => navigate('/cuenta')}
      className="inline-flex size-9 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-ink ring-2 ring-accent/20 transition-transform hover:scale-105"
      aria-label={`Tu cuenta (${user.email ?? 'Google'})`}
      title={user.email ?? undefined}
    >
      {initial}
    </button>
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
  const store = useStore()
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
            <AccountButton />
          </nav>
          <div className="flex items-center gap-1 sm:hidden">
            <ThemeSwitch />
            <AccountButton />
          </div>
        </div>
      </header>

      <main id="main" className={`mx-auto max-w-6xl px-4 sm:px-6 ${inTest ? 'pb-10' : 'pb-28 sm:pb-16'}`}>
        {children}
      </main>

      {!inTest && (
        <footer className="no-print mx-auto hidden max-w-6xl border-t border-line px-6 py-8 text-xs text-ink-3 sm:flex sm:items-center sm:justify-between">
          <span>Personalidad 360 · {store.user ? 'Sincronizado con tu cuenta' : 'Modo invitado: tus datos se guardan en este navegador'}</span>
          <span className="flex gap-4">
            <button onClick={() => navigate('/presentacion')} className="hover:text-ink">
              Sobre el test
            </button>
            <button onClick={() => navigate('/metodologia')} className="hover:text-ink">
              Metodología y privacidad
            </button>
          </span>
        </footer>
      )}

      {/* Barra inferior en móvil (oculta durante el cuestionario para no distraer) */}
      {!inTest && (
      <nav
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl sm:hidden"
        aria-label="Principal"
      >
        <div className="grid grid-cols-5">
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
