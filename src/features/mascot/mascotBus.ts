import { useSyncExternalStore } from 'react'
import { accepts, MASCOT_STATES, stateForEvent } from './mascotStates'
import type { MascotState, Reaction, VisualEvent } from './mascotStates'

// Un único sitio donde la mascota se entera de lo que pasa. Cualquier mascota montada (Inicio, una
// celebración…) lee de aquí; ninguna decide por su cuenta. La reacción dura lo que dice su estado y luego
// se borra sola: la mascota vuelve a su reposo sin que nadie lo ordene.

let current: Reaction | null = null
let counter = 0
let timer: number | undefined
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((listener) => listener())
}

export function reactMascot(state: MascotState) {
  const spec = MASCOT_STATES[state]
  if (spec.ms <= 0) return
  const now = Date.now()
  if (!accepts(current, state, now)) return
  counter += 1
  current = { state, id: counter, until: now + spec.ms }
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    current = null
    emit()
  }, spec.ms)
  emit()
}

/** Para el sistema de celebraciones: "ha pasado esto" → la mascota reacciona si corresponde. */
export function visualEvent(event: VisualEvent) {
  const state = stateForEvent(event)
  if (state) reactMascot(state)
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

// Saludo de la mascota al entrar en la app: una vez por sesión (no cada vez que vuelves a Inicio)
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
  return 'happy'
}
