// Estados de la mascota y cómo reacciona a lo que pasa en la app. TypeScript puro (se puede probar suelto).
//
// La mascota son 6 poses en imagen (public/mascota/*.webp), sin capas editables. Por eso cada estado es
// "una pose + un movimiento" (solo transform): nada de Rive hasta tener la mascota dibujada por partes
// (ver docs/ANIMACIONES.md). Si el día de mañana hay un .riv, solo cambia el componente LiveMascot.

import type { MascotPose } from '@/components/Mascot'

export type MascotState =
  | 'idle'
  | 'happy'
  | 'excited'
  | 'celebrate'
  | 'sleepy'
  | 'encourage'
  | 'levelUp'
  | 'achievement'
  | 'teamSuccess'

type Spec = {
  pose: MascotPose
  anim: string // clase completa (Tailwind) de src/styles/index.css
  ms: number // cuánto dura la reacción; 0 = estado de reposo (no vuelve a ningún sitio)
  priority: number // una reacción menos importante no interrumpe a otra más importante que está sonando
}

export const MASCOT_STATES: Record<MascotState, Spec> = {
  idle: { pose: 'default', anim: 'animate-breathe', ms: 0, priority: 0 },
  sleepy: { pose: 'sleep', anim: 'animate-breathe', ms: 0, priority: 0 },
  happy: { pose: 'gym', anim: 'mascot-happy', ms: 700, priority: 1 },
  encourage: { pose: 'gym', anim: 'mascot-encourage', ms: 900, priority: 1 },
  excited: { pose: 'cheer', anim: 'mascot-excited', ms: 1000, priority: 2 },
  celebrate: { pose: 'cheer', anim: 'mascot-celebrate', ms: 1500, priority: 3 },
  achievement: { pose: 'star', anim: 'mascot-achievement', ms: 1700, priority: 4 },
  teamSuccess: { pose: 'cheer', anim: 'mascot-team', ms: 2400, priority: 5 },
  levelUp: { pose: 'star', anim: 'mascot-levelup', ms: 2600, priority: 5 },
}

/** Eventos visuales de la app (los avisan las pantallas / el sistema de celebraciones, nunca la mascota). */
export type VisualEvent =
  | { type: 'XP_GAINED'; amount: number }
  | { type: 'DAILY_GOAL_COMPLETED' }
  | { type: 'ACHIEVEMENT_UNLOCKED'; epic: boolean }
  | { type: 'LEVEL_UP' }
  | { type: 'TEAM_CHALLENGE_COMPLETED' }

// XP a partir del cual la mascota se emociona de verdad (un hábito normal da menos)
export const EXCITED_XP = 25

/** Qué estado provoca cada evento. null = la mascota no reacciona (p. ej. XP negativo al desmarcar). */
export function stateForEvent(event: VisualEvent): MascotState | null {
  switch (event.type) {
    case 'XP_GAINED':
      if (!(event.amount > 0)) return null
      return event.amount >= EXCITED_XP ? 'excited' : 'happy'
    case 'DAILY_GOAL_COMPLETED':
      return 'celebrate'
    case 'ACHIEVEMENT_UNLOCKED':
      return 'achievement'
    case 'LEVEL_UP':
      return 'levelUp'
    case 'TEAM_CHALLENGE_COMPLETED':
      return 'teamSuccess'
  }
}

export type Reaction = { state: MascotState; id: number; until: number }

/**
 * ¿Se acepta una reacción nueva mientras suena otra?
 * - Una más importante interrumpe; una menos importante, no.
 * - La misma que ya está sonando no se repite (evita doble salto cuando llegan dos avisos del mismo toque).
 * - A igual importancia y distinta, la nueva sustituye.
 */
export function accepts(current: Reaction | null, incoming: MascotState, now: number): boolean {
  if (!current || now >= current.until) return true
  if (current.state === incoming) return false
  return MASCOT_STATES[incoming].priority >= MASCOT_STATES[current.state].priority
}
