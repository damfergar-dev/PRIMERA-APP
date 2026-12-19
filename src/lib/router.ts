import { useSyncExternalStore } from 'react'

/**
 * Router mínimo basado en hash (#/ruta). Funciona sin servidor y desde file://.
 * Permite registrar un «guard» que pide confirmación antes de abandonar una vista.
 */
export interface Route {
  path: string
  segments: string[]
  query: URLSearchParams
}

type Guard = (to: string) => boolean | Promise<boolean>
let guard: Guard | null = null
let lastHash = normalize(window.location.hash)
/** Destino ya aprobado (o forzado) que no debe volver a pasar por el guard. */
let approved: string | null = null
/** Hash que estamos restaurando tras cancelar una navegación. */
let restoring: string | null = null

function normalize(hash: string) {
  const h = hash.replace(/^#/, '')
  return h.startsWith('/') ? h : `/${h}`
}

function parse(hash: string): Route {
  const [path, qs = ''] = normalize(hash).split('?')
  return { path, segments: path.split('/').filter(Boolean), query: new URLSearchParams(qs) }
}

const listeners = new Set<() => void>()

function commit(next: string) {
  lastHash = next
  cache = null
  window.scrollTo({ top: 0 })
  listeners.forEach((l) => l())
}

window.addEventListener('hashchange', async () => {
  const next = normalize(window.location.hash)
  if (restoring !== null && next === restoring) {
    restoring = null
    return
  }
  if (next === lastHash) return
  if (approved === next) {
    approved = null
    commit(next)
    return
  }
  if (guard) {
    const ok = await guard(next)
    if (!ok) {
      restoring = lastHash
      window.location.hash = lastHash
      return
    }
  }
  commit(next)
})

export function setNavigationGuard(g: Guard | null) {
  guard = g
}

export async function navigate(to: string, opts: { force?: boolean } = {}) {
  const target = normalize(to)
  if (target === lastHash) return
  if (guard && !opts.force) {
    const ok = await guard(target)
    if (!ok) return
  }
  approved = target
  window.location.hash = target
}

let cache: Route | null = null
function snapshot(): Route {
  if (!cache) cache = parse(lastHash)
  return cache
}

export function useRoute(): Route {
  return useSyncExternalStore((cb) => {
    listeners.add(cb)
    return () => listeners.delete(cb)
  }, snapshot)
}
