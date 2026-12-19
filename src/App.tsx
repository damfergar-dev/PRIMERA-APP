import { lazy, Suspense, useEffect } from 'react'
import { ToastProvider } from './components/Toast'
import { ConfirmProvider } from './components/ConfirmDialog'
import { Layout } from './components/Layout'
import { StoreProvider } from './lib/store'
import { useRoute } from './lib/router'
import HomePage from './pages/HomePage'
import TestPage from './pages/TestPage'
import NotFound from './pages/NotFound'

const ResultsPage = lazy(() => import('./pages/ResultsPage'))
const HistoryPage = lazy(() => import('./pages/HistoryPage'))
const ComparePage = lazy(() => import('./pages/ComparePage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const MethodologyPage = lazy(() => import('./pages/MethodologyPage'))

const TITLES: Record<string, string> = {
  '': 'Inicio',
  test: 'Cuestionario',
  resultados: 'Informe de resultados',
  historial: 'Historial',
  comparar: 'Comparativa',
  ajustes: 'Ajustes',
  metodologia: 'Metodología',
}

function Router() {
  const { segments, query } = useRoute()
  const [root = '', param] = segments

  useEffect(() => {
    document.title = `${TITLES[root] ?? 'Página no encontrada'} · Personalidad 360`
  }, [root])

  switch (root) {
    case '':
      return <HomePage />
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
          </Layout>
        </StoreProvider>
      </ConfirmProvider>
    </ToastProvider>
  )
}
