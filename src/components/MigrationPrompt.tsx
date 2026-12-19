import { useState } from 'react'
import { CloudUpload } from 'lucide-react'
import { Button } from './ui'
import { useStore } from '../lib/store'
import { loadLocalData } from '../lib/repo'

/** Tras iniciar sesión, ofrece subir a la cuenta los datos guardados en modo invitado. */
export function MigrationPrompt() {
  const store = useStore()
  const [busy, setBusy] = useState(false)
  if (!store.pendingMigration || !store.user) return null
  const local = loadLocalData()
  const parts = [
    local.history.length && `${local.history.length} ${local.history.length === 1 ? 'evaluación' : 'evaluaciones'}`,
    local.checkins.length && `${local.checkins.length} ${local.checkins.length === 1 ? 'check-in' : 'check-ins'}`,
    local.journal.length && `${local.journal.length} ${local.journal.length === 1 ? 'entrada de diario' : 'entradas de diario'}`,
    local.pulses.length && `${local.pulses.length} ${local.pulses.length === 1 ? 'mini-test' : 'mini-tests'}`,
  ].filter(Boolean)
  const resolve = async (upload: boolean) => {
    setBusy(true)
    await store.resolveMigration(upload)
    setBusy(false)
  }
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-4 sm:items-center" role="presentation">
      <div className="anim-fade-in absolute inset-0 bg-black/40 backdrop-blur-[2px]" />
      <div role="dialog" aria-modal="true" aria-labelledby="mig-title" className="anim-pop relative w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-pop">
        <div className="flex gap-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
            <CloudUpload className="size-5" aria-hidden />
          </span>
          <div>
            <h2 id="mig-title" className="text-base font-semibold text-ink">
              ¿Guardar en tu cuenta lo que tienes en este dispositivo?
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
              Antes de iniciar sesión usabas la app como invitado y hay {parts.join(', ')} guardados en este navegador. Puedes añadirlos a tu cuenta para no
              perderlos. No se duplicará nada de lo que ya tengas.
            </p>
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => resolve(false)} disabled={busy}>
            Ahora no
          </Button>
          <Button onClick={() => resolve(true)} loading={busy}>
            Añadir a mi cuenta
          </Button>
        </div>
      </div>
    </div>
  )
}
