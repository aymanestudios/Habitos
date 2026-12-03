// Estados de Xeno, qué clips usa cada uno y a qué evento REAL responde. TypeScript puro (se prueba suelto).
//
// Un estado = un grupo de clips oficiales (para que no repita siempre el mismo), cuántas veces se reproduce
// y su prioridad. Al acabar, Xeno vuelve SOLO a su pose de reposo de esa pantalla.
// La ficha de cada clip (qué hace, eventos, precarga…) está en xenoAnimations.ts.

import { CLIPS } from './xenoClips'
import type { XenoClip } from './xenoClips'

/** 1 Reposo · 2 Interacciones normales · 3 Logros importantes · 4 Grandes celebraciones */
export type Priority = 1 | 2 | 3 | 4

export type MascotState =
  | 'idle'
  | 'personality'
  | 'happy'
  | 'excited'
  | 'habit'
  | 'welcome'
  | 'encourage'
  | 'taskDone'
  | 'teamProgress'
  | 'teamMilestone'
  | 'teamAccepted'
  | 'friendAdded'
  | 'celebrate'
  | 'reward'
  | 'rewardRare'
  | 'rewardLegend'
  | 'achievement'
  | 'levelUp'
  | 'bigLevel'
  | 'teamSuccess'
  | 'oops'

type Spec = {
  clips: XenoClip[] // se elige uno (sin repetir el anterior)
  loops: number // 0 = reposo (en bucle mientras dure)
  priority: Priority
  motion?: string // "pop" CSS (solo transform) para los momentos grandes
}

export const MASCOT_STATES: Record<MascotState, Spec> = {
  idle: { clips: ['breathe'], loops: 0, priority: 1 },
  personality: { clips: ['blink', 'look'], loops: 1, priority: 1 },
  happy: { clips: ['habitDone', 'thumbsUp', 'jumpJoy', 'clap', 'checkMark', 'jumpLand'], loops: 1, priority: 2 },
  habit: { clips: ['habitDone'], loops: 1, priority: 2 }, // el clip lo decide el título del hábito (habitClip)
  excited: { clips: ['jumpStars', 'jumpBoost', 'jumpSparkle', 'coin'], loops: 1, priority: 2 },
  welcome: { clips: ['wave'], loops: 2, priority: 2 },
  encourage: { clips: ['cheer', 'flameRecover', 'calm'], loops: 1, priority: 2 },
  taskDone: { clips: ['laptopDone', 'checkMark', 'thumbsUp'], loops: 1, priority: 2 },
  teamProgress: { clips: ['clap', 'jumpWink'], loops: 1, priority: 2 },
  teamMilestone: { clips: ['jumpSparkle', 'jumpStars'], loops: 1, priority: 3 },
  teamAccepted: { clips: ['challenge'], loops: 1, priority: 3 },
  friendAdded: { clips: ['highFive'], loops: 1, priority: 3 },
  celebrate: { clips: ['checklistCrown', 'trophy'], loops: 1, priority: 3 },
  reward: { clips: ['chestStar', 'coin'], loops: 1, priority: 3, motion: 'mascot-pop' },
  rewardRare: { clips: ['chestGem'], loops: 1, priority: 3, motion: 'mascot-pop' },
  rewardLegend: { clips: ['chestLegend'], loops: 1, priority: 4, motion: 'mascot-pop' },
  achievement: { clips: ['trophyGet', 'trophy'], loops: 1, priority: 3, motion: 'mascot-pop' },
  levelUp: { clips: ['levelUp'], loops: 1, priority: 4, motion: 'mascot-pop' },
  bigLevel: { clips: ['crown'], loops: 1, priority: 4, motion: 'mascot-pop-big' },
  teamSuccess: { clips: ['highFive'], loops: 2, priority: 4, motion: 'mascot-pop' },
  oops: { clips: ['clumsy'], loops: 1, priority: 2 },
}

/** Cuánto dura un estado con un clip concreto (0 = reposo). Es la duración REAL del archivo × vueltas. */
export function durationOf(state: MascotState, clip: XenoClip = MASCOT_STATES[state].clips[0]): number {
  const spec = MASCOT_STATES[state]
  return spec.loops > 0 ? CLIPS[clip].ms * spec.loops : 0
}

// Último clip usado en cada estado: el siguiente será otro (variedad sin repetir)
const lastPick: Partial<Record<string, XenoClip>> = {}

/** Elige el clip de un grupo sin repetir el anterior. `random` se puede inyectar en las pruebas. */
export function pickFrom(key: string, pool: XenoClip[], random: () => number = Math.random): XenoClip {
  const options = pool.length > 1 ? pool.filter((clip) => clip !== lastPick[key]) : pool
  const clip = options[Math.floor(random() * options.length) % options.length]
  lastPick[key] = clip
  return clip
}

export function pickClip(state: MascotState, random?: () => number): XenoClip {
  return pickFrom(state, MASCOT_STATES[state].clips, random)
}

// Hábitos con animación propia según su nombre (sin tildes ni mayúsculas). Si no encaja ninguno: grupo "happy".
const HABIT_CLIPS: [RegExp, XenoClip][] = [
  [/agua|beber|hidrat/, 'water'],
  [/leer|lectura|libro|pagina/, 'readLearn'],
  [/correr|pasos|caminar|andar|running|cardio|bici/, 'runAcross'],
  [/gym|gimnasio|entren|ejercicio|deporte|flexion|pesas|abdominal/, 'jumpBoost'],
  [/ordenar|limpi|habitacion|cama|casa|fregar/, 'clean'],
  [/estudi|trabaj|program|deberes|clase|tarea|codigo/, 'laptopDone'],
  [/medit|respir|yoga|relaj|mindful/, 'calm'],
  [/movil|redes|pantalla|distrac|instagram|tiktok/, 'focus'],
  [/escribir|diario|planific|agenda|organiz/, 'checklistPencil'],
  [/dormir|sueno|acostar|descans/, 'yawn'],
]

export function normalize(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

/** Clip especial para un hábito por su nombre, o null. */
export function habitClip(title: string): XenoClip | null {
  const name = normalize(title)
  for (const [pattern, clip] of HABIT_CLIPS) if (pattern.test(name)) return clip
  return null
}

/** Eventos visuales (solo cosas confirmadas por el servidor o por una acción tuya ya completada). */
export type VisualEvent =
  | { type: 'XP_GAINED'; amount: number }
  | { type: 'HABIT_COMPLETED'; title: string; xp: number }
  | { type: 'DAILY_GOAL_COMPLETED' }
  | { type: 'REWARD_UNLOCKED'; rarity: 'common' | 'special' | 'epic' | 'legendary' }
  | { type: 'LEVEL_UP'; to: number }
  | { type: 'TASK_DONE' }
  | { type: 'FRIEND_ADDED' }
  | { type: 'TEAM_ACCEPTED' }
  | { type: 'TEAM_PROGRESS' }
  | { type: 'TEAM_MILESTONE' }
  | { type: 'TEAM_CHALLENGE_COMPLETED' }

// XP a partir del cual Xeno se emociona de verdad (un hábito normal da menos)
export const EXCITED_XP = 25
// Niveles "importantes": múltiplos de 5 (regla explícita: 5, 10, 15…)
export const BIG_LEVEL_EVERY = 5

export function isBigLevel(level: number): boolean {
  return Number.isInteger(level) && level > 0 && level % BIG_LEVEL_EVERY === 0
}

export type Reaction = { state: MascotState; clip: XenoClip; id: number; until: number }

/** Qué estado (y, si hace falta, qué clip) provoca cada evento. null = Xeno no reacciona. */
export function stateForEvent(event: VisualEvent): { state: MascotState; clip?: XenoClip } | null {
  switch (event.type) {
    case 'XP_GAINED':
      if (!(event.amount > 0)) return null
      return { state: event.amount >= EXCITED_XP ? 'excited' : 'happy' }
    case 'HABIT_COMPLETED': {
      if (!(event.xp > 0)) return null
      const special = habitClip(event.title)
      if (special) return { state: 'habit', clip: special }
      return { state: event.xp >= EXCITED_XP ? 'excited' : 'happy' }
    }
    case 'DAILY_GOAL_COMPLETED':
      return { state: 'celebrate' }
    case 'REWARD_UNLOCKED':
      return { state: event.rarity === 'legendary' ? 'rewardLegend' : event.rarity === 'common' ? 'reward' : 'rewardRare' }
    case 'LEVEL_UP':
      return { state: isBigLevel(event.to) ? 'bigLevel' : 'levelUp' }
    case 'TASK_DONE':
      return { state: 'taskDone' }
    case 'FRIEND_ADDED':
      return { state: 'friendAdded' }
    case 'TEAM_ACCEPTED':
      return { state: 'teamAccepted' }
    case 'TEAM_PROGRESS':
      return { state: 'teamProgress' }
    case 'TEAM_MILESTONE':
      return { state: 'teamMilestone' }
    case 'TEAM_CHALLENGE_COMPLETED':
      return { state: 'teamSuccess' }
  }
}

/**
 * ¿Se acepta una reacción nueva mientras suena otra?
 * - Una más importante interrumpe; una menos importante, no.
 * - A igual importancia, la nueva sustituye (dos hábitos seguidos: dos reacciones, nunca superpuestas).
 * Los duplicados de un MISMO evento se filtran antes, por su clave (ver mascotBus).
 */
export function accepts(current: Pick<Reaction, 'state' | 'until'> | null, incoming: MascotState, now: number): boolean {
  if (!current || now >= current.until) return true
  return MASCOT_STATES[incoming].priority >= MASCOT_STATES[current.state].priority
}
