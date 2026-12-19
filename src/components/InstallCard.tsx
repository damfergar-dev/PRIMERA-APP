import { useEffect, useState } from 'react'
import { Smartphone } from 'lucide-react'
import { Button, Card } from './ui'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  deferred = e as BeforeInstallPromptEvent
  listeners.forEach((l) => l())
})

const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)

/** Tarjeta para instalar la app en el dispositivo. */
export function InstallCard() {
  const [canPrompt, setCanPrompt] = useState(!!deferred)
  const [installed, setInstalled] = useState(isStandalone)
  useEffect(() => {
    const on = () => setCanPrompt(!!deferred)
    listeners.add(on)
    const done = () => setInstalled(true)
    window.addEventListener('appinstalled', done)
    return () => {
      listeners.delete(on)
      window.removeEventListener('appinstalled', done)
    }
  }, [])

  const install = async () => {
    if (!deferred) return
    await deferred.prompt()
    const { outcome } = await deferred.userChoice
    if (outcome === 'accepted') setInstalled(true)
    deferred = null
    setCanPrompt(false)
  }

  return (
    <Card className="mt-4 p-6">
      <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
        <Smartphone className="size-4 text-accent" aria-hidden /> Instalar en el móvil
      </h2>
      {installed ? (
        <p className="mt-1 text-[13px] text-ink-3">La app ya está instalada en este dispositivo.</p>
      ) : canPrompt ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-ink-3">Añade Personalidad 360 a tu pantalla de inicio y ábrela como cualquier otra app.</p>
          <Button onClick={install}>Instalar app</Button>
        </div>
      ) : (
        <p className="mt-1 text-[13px] leading-relaxed text-ink-3">
          {isIOS()
            ? 'En iPhone: abre esta web en Safari, pulsa el botón Compartir (el cuadrado con la flecha) y elige «Añadir a pantalla de inicio».'
            : 'En Android: abre esta web en Chrome, pulsa el menú ⋮ y elige «Instalar aplicación» o «Añadir a pantalla de inicio».'}
        </p>
      )}
    </Card>
  )
}
