import { lazy, Suspense, useEffect } from 'react'
import { ToastProvider } from './components/Toast'
import { ConfirmProvider } from './components/ConfirmDialog'
import { Layout } from './components/Layout'
import { StoreProvider } from './lib/store'
import { useRoute } from './lib/router'
import HomePage from './pages/HomePage'
import TestPage from './pages/TestPage'
import NotFound from './pages/NotFound'
import { useStore } from './lib/store'
import { MigrationPrompt } from './components/MigrationPrompt'

const ResultsPage = lazy(() => import('./pages/ResultsPage'))
const HistoryPage = lazy(() => import('./pages/HistoryPage'))
const ComparePage = lazy(() => import('./pages/ComparePage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const MethodologyPage = lazy(() => import('./pages/MethodologyPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const AccountPage = lazy(() => import('./pages/AccountPage'))
const CheckinPage = lazy(() => import('./pages/CheckinPage'))
const ProgressPage = lazy(() => import('./pages/ProgressPage'))
const JournalPage = lazy(() => import('./pages/JournalPage'))
const PulsePage = lazy(() => import('./pages/PulsePage'))

const TITLES: Record<string, string> = {
  '': 'Inicio',
  test: 'Cuestionario',
  resultados: 'Informe de resultados',
  historial: 'Historial',
  comparar: 'Comparativa',
  ajustes: 'Ajustes',
  metodologia: 'Metodología',
  presentacion: 'Sobre el test',
  cuenta: 'Tu cuenta',
  checkin: 'Check-in diario',
  progreso: 'Mi progreso',
  diario: 'Diario',
  seguimiento: 'Mini-test',
}

function Router() {
  const { segments, query } = useRoute()
  const [root = '', param] = segments
  const store = useStore()

  useEffect(() => {
    document.title = `${TITLES[root] ?? 'Página no encontrada'} · Personalidad 360`
  }, [root])

  // Mientras llega la primera sincronización de la cuenta, no se muestra contenido
  // (evita, por ejemplo, empezar un test nuevo cuando ya había uno en curso).
  if (!store.ready && root !== 'cuenta' && root !== 'metodologia') return <PageFallback />

  switch (root) {
    case '':
      return store.history.length > 0 ? <DashboardPage /> : <HomePage />
    case 'presentacion':
      return <HomePage />
    case 'cuenta':
      return <AccountPage />
    case 'checkin':
      return <CheckinPage />
    case 'progreso':
      return <ProgressPage />
    case 'diario':
      return <JournalPage key={param} id={param ?? 'nuevo'} />
    case 'seguimiento':
      return <PulsePage dim={param} />
    case 'test':
      return <TestPage />
    case 'resultados':
      return <ResultsPage key={param} id={param ?? ''} />
    case 'historial':
      return <HistoryPage />
    case 'comparar':
      return <ComparePage a={query.get('a') ?? ''} b={query.get('b') ?? ''} />
    case 'ajustes':
      return <SettingsPage />
    case 'metodologia':
      return <MethodologyPage />
    default:
      return <NotFound />
  }
}

function PageFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center" role="status" aria-label="Cargando">
      <div className="size-6 animate-spin rounded-full border-2 border-line-strong border-t-accent" />
    </div>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <StoreProvider>
          <Layout>
            <Suspense fallback={<PageFallback />}>
              <Router />
            </Suspense>
            <MigrationPrompt />
          </Layout>
        </StoreProvider>
      </ConfirmProvider>
    </ToastProvider>
  )
}
