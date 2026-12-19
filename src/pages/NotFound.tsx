import { Compass } from 'lucide-react'
import { Button, EmptyState } from '../components/ui'
import { navigate } from '../lib/router'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl pt-16">
      <EmptyState
        icon={<Compass className="size-5" />}
        title="Página no encontrada"
        description="La dirección no corresponde a ninguna sección de Personalidad 360."
        action={<Button onClick={() => navigate('/')}>Volver al inicio</Button>}
      />
    </div>
  )
}
