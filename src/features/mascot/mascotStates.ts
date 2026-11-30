// Estados de Xeno y a qué evento real responde cada uno. TypeScript puro (se prueba suelto).
//
// Un estado = qué clip oficial reproduce, cuántas veces (vueltas) y con qué prioridad.
// Las reacciones duran lo que dura el clip × vueltas y después Xeno vuelve SOLO a su reposo.
// El catálogo de las 40 animaciones pedidas (y cuáles faltan) está en xenoAnimations.ts.

import { CLIPS } from './xenoClips'
import type { XenoClip } from './xenoClips'

export type MascotState =
  | 'idle'
  | 'sleepy'
  | 'happy'
  | 'excited'
  | 'checklist'
  | 'welcome'
  | 'encourage'
  | 'curious'
  | 'teamProgress'
  | 'celebrate'
  | 'reward'
  | 'achievement'
  | 'levelUp'
  | 'bigLevel'
  | 'teamSuccess'

/** 0 baja (reposo) · 1 media (hábitos, XP, mensajes) · 2 alta (objetivos, logros) · 3 máxima (nivel, retos, grandes celebraciones) */
export type Priority = 0 | 1 | 2 | 3

type Spec = {
  clip: XenoClip
  loops: number // 0 = estado de reposo (en bucle mientras dure)
  priority: Priority
  motion?: string // movimiento CSS extra (solo transform) para los momentos grandes
}

export const MASCOT_STATES: Record<MascotState, Spec> = {
  idle: { clip: 'idle', loops: 0, priority: 0 },
  sleepy: { clip: 'sleep', loops: 0, priority: 0 },
  curious: { clip: 'read', loops: 1, priority: 0 },
  happy: { clip: 'jump', loops: 1, priority: 1 },
  excited: { clip: 'jump', loops: 2, priority: 1 },
  checklist: { clip: 'checklist', loops: 1, priority: 1 },
  welcome: { clip: 'wave', loops: 1, priority: 1 },
  encourage: { clip: 'calm', loops: 1, priority: 1 },
  teamProgress: { clip: 'jump', loops: 1, priority: 1 },
  celebrate: { clip: 'trophy', loops: 2, priority: 2 },
  reward: { clip: 'magic', loops: 1, priority: 2, motion: 'mascot-pop' },
  achievement: { clip: 'trophy', loops: 2, priority: 2, motion: 'mascot-pop' },
  levelUp: { clip: 'magic', loops: 2, priority: 3, motion: 'mascot-pop' },
  bigLevel: { clip: 'magic', loops: 3, priority: 3, motion: 'mascot-pop-big' },
  teamSuccess: { clip: 'jump', loops: 3, priority: 3, motion: 'mascot-pop' },
}

/** Cuánto dura la reacción (0 = reposo). */
export function durationOf(state: MascotState): number {
  const spec = MASCOT_STATES[state]
  return spec.loops > 0 ? CLIPS[spec.clip].ms * spec.loops : 0
}

/** Eventos visuales de la app (los avisan el sistema de celebraciones y los vigilantes; nunca la mascota). */
export type VisualEvent =
  | { type: 'XP_GAINED'; amount: number }
  | { type: 'DAILY_GOAL_COMPLETED' }
  | { type: 'REWARD_UNLOCKED'; special: boolean }
  | { type: 'LEVEL_UP'; to: number }
  | { type: 'TEAM_PROGRESS' }
  | { type: 'TEAM_CHALLENGE_COMPLETED' }

// XP a partir del cual Xeno se emociona de verdad (un hábito normal da menos)
export const EXCITED_XP = 25
// Niveles "importantes": múltiplos de 5 (regla explícita: 5, 10, 15…)
export const BIG_LEVEL_EVERY = 5

export function isBigLevel(level: number): boolean {
  return Number.isInteger(level) && level > 0 && level % BIG_LEVEL_EVERY === 0
}

/** Qué estado provoca cada evento. null = Xeno no reacciona (p. ej. XP negativo al desmarcar). */
export function stateForEvent(event: VisualEvent): MascotState | null {
  switch (event.type) {
    case 'XP_GAINED':
      if (!(event.amount > 0)) return null
      return event.amount >= EXCITED_XP ? 'excited' : 'happy'
    case 'DAILY_GOAL_COMPLETED':
      return 'celebrate'
    case 'REWARD_UNLOCKED':
      return event.special ? 'achievement' : 'reward'
    case 'LEVEL_UP':
      return isBigLevel(event.to) ? 'bigLevel' : 'levelUp'
    case 'TEAM_PROGRESS':
      return 'teamProgress'
    case 'TEAM_CHALLENGE_COMPLETED':
      return 'teamSuccess'
  }
}

export type Reaction = { state: MascotState; id: number; until: number }

/**
 * ¿Se acepta una reacción nueva mientras suena otra?
 * - Una más importante interrumpe; una menos importante, no (se descarta: es una reacción, no una celebración).
 * - A igual importancia, la nueva sustituye (dos hábitos seguidos: dos saltos).
 * Los duplicados de un MISMO evento se filtran antes, por su clave (ver mascotBus).
 */
export function accepts(current: Reaction | null, incoming: MascotState, now: number): boolean {
  if (!current || now >= current.until) return true
  return MASCOT_STATES[incoming].priority >= MASCOT_STATES[current.state].priority
}
