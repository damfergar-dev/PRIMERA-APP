/** Carga diferida del SDK de Firebase: solo se descarga si las cuentas están configuradas. */
import { cloudEnabled } from './config'

type CloudModule = typeof import('./firebase')
let mod: Promise<CloudModule> | null = null

export function loadCloud(): Promise<CloudModule> {
  if (!cloudEnabled) return Promise.reject(new Error('Las cuentas no están configuradas en esta instalación.'))
  if (!mod) mod = import('./firebase')
  return mod
}

export { cloudEnabled }
