import { useSyncExternalStore } from 'react'

/**
 * Router mínimo basado en hash. Funciona sin servidor, desde file:// y dentro de
 * marcos de terceros. Las rutas internas se escriben como "/resultados/ID" y en
 * la URL se guardan como un nombre simple: #resultados--ID (solo letras, números
 * y guiones), con "--" como separador. También acepta el formato antiguo #/ruta.
 * Permite registrar un «guard» que pide confirmación antes de abandonar una vista.
 */
export interface Route {
  path: string
  segments: string[]
  query: URLSearchParams
}

type Guard = (to: string) => boolean | Promise<boolean>
let guard: Guard | null = null
/** Destino ya aprobado (o forzado) que no debe volver a pasar por el guard. */
let approved: string | null = null
/** Hash que estamos restaurando tras cancelar una navegación. */
let restoring: string | null = null

const SEP = '--'
/** Parámetros de consulta que se codifican como segmentos, en este orden. */
const QUERY_KEYS: Record<string, string[]> = { comparar: ['a', 'b'] }

/** Convierte una ruta interna ("/comparar?a=1&b=2") o un hash a su nombre canónico ("comparar--1--2"). */
function normalize(input: string) {
  let h = input.replace(/^#/, '')
  if (!h.startsWith('/')) return h === 'inicio' ? '' : h
  const [path, qs = ''] = h.split('?')
  const segs = path.split('/').filter(Boolean)
  const q = new URLSearchParams(qs)
  for (const k of QUERY_KEYS[segs[0]] ?? []) segs.push(q.get(k) ?? '')
  h = segs.map((x) => x.replace(/[^A-Za-z0-9-]/g, '')).join(SEP)
  return h
}

// Se inicializa después de definir SEP y QUERY_KEYS: normalize() los necesita.
let lastHash = normalize(window.location.hash)

function parse(hash: string): Route {
  const tokens = normalize(hash).split(SEP).filter(Boolean)
  const [root = ''] = tokens
  const keys = QUERY_KEYS[root] ?? []
  const segments = keys.length ? [root] : tokens
  const query = new URLSearchParams()
  keys.forEach((k, i) => query.set(k, tokens[i + 1] ?? ''))
  return { path: `/${segments.join('/')}`, segments, query }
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
      window.location.hash = lastHash || 'inicio'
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
  window.location.hash = target || 'inicio'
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
