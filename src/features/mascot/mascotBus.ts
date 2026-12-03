import { useSyncExternalStore } from 'react'
import { accepts, durationOf, pickClip, stateForEvent } from './mascotStates'
import type { MascotState, Reaction, VisualEvent } from './mascotStates'
import type { XenoClip } from './xenoClips'

// El controlador de Xeno: un único sitio donde se entera de lo que pasa.
// Las pantallas y vigilantes avisan con visualEvent(evento, clave). Aquí se decide:
//   1) si es un evento repetido (misma clave = mismo evento real) → se ignora;
//   2) qué estado y qué clip le tocan (mascotStates; el clip se elige aquí una vez, todos los Xeno ven el mismo);
//   3) si puede interrumpir lo que está sonando (prioridades).
// Cada Xeno montado (LiveMascot) escucha y lo reproduce si está a la vista. Las celebraciones grandes
// (ventanas) van aparte, por la cola de CelebrationProvider: nunca se superponen.

let current: Reaction | null = null
let counter = 0
let timer: number | undefined
const listeners = new Set<() => void>()

// Claves de eventos ya vistos en esta sesión (las de nivel/logros además se guardan por dispositivo en sus vigilantes)
const seenKeys: string[] = []
const SEEN_MAX = 100

function emit() {
  listeners.forEach((listener) => listener())
}

export function reactMascot(state: MascotState, chosen?: XenoClip) {
  const now = Date.now()
  if (!accepts(current, state, now)) return
  const clip = chosen ?? pickClip(state)
  const ms = durationOf(state, clip)
  if (ms <= 0) return
  counter += 1
  current = { state, clip, id: counter, until: now + ms }
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    current = null
    emit()
  }, ms)
  emit()
}

/** ¿Ya se reaccionó a este evento? (y lo apunta). Sin clave, cada aviso es un evento nuevo. */
export function isDuplicateEvent(key: string | undefined): boolean {
  if (!key) return false
  if (seenKeys.includes(key)) return true
  seenKeys.push(key)
  if (seenKeys.length > SEEN_MAX) seenKeys.shift()
  return false
}

/** "Ha pasado esto" → Xeno reacciona si corresponde. `key` identifica el evento real (p. ej. `level:7`). */
export function visualEvent(event: VisualEvent, key?: string) {
  if (isDuplicateEvent(key)) return
  const result = stateForEvent(event)
  if (result) reactMascot(result.state, result.clip)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useMascotReaction(): Reaction | null {
  return useSyncExternalStore(subscribe, () => current)
}

// Saludo de Xeno al entrar en la app: una vez por sesión (no cada vez que vuelves a Inicio ni en cada render)
let greeted = false
export function greetOnce(): MascotState | undefined {
  if (greeted) return undefined
  greeted = true
  try {
    if (sessionStorage.getItem('pg-mascot-greeted')) return undefined
    sessionStorage.setItem('pg-mascot-greeted', '1')
  } catch {
    // sin almacenamiento: con la variable basta
  }
  return 'welcome'
}
