// Qué dice y cómo se mueve la mascota según cómo te va. TypeScript puro.
// Tono siempre amable: anima, nunca riñe.

import type { XenoClip } from '@/features/mascot/xenoClips'

export type MascotMood = 'sleepy' | 'hello' | 'cheer' | 'proud' | 'party' | 'worried' | 'rest' | 'new'

export type MascotInput = {
  hasHabits: boolean
  total: number // hábitos diarios de hoy
  done: number
  streak: number
  hour: number // 0-23, hora local
  date: string // YYYY-MM-DD (para variar la frase cada día)
}

const LINES: Record<MascotMood, string[]> = {
  new: ['¡Hola! Soy Xeno. Crea tu primer hábito y empezamos juntos.'],
  sleepy: ['Buenos días… *bosteza* ¿Empezamos con algo fácil?', 'Aún con legañas, pero listo para ayudarte.'],
  hello: ['¡Hoy es buen día para sumar XP!', 'Un hábito pequeño ya cuenta. ¿Cuál hacemos primero?', '¡Vamos allá! Yo te animo desde aquí.'],
  cheer: ['¡Bien! Ya has empezado, lo más difícil.', 'Sigue así, lo estás haciendo genial.', '¡Paso a paso! Cada uno suma.'],
  proud: ['¡Casi lo tienes! Un empujón más.', 'Estoy muy orgulloso de ti. ¡Falta poquito!'],
  party: ['¡DÍA COMPLETO! 🎉 Eres una máquina.', '¡Todo hecho! Hoy toca celebrarlo.', '¡Lo has clavado! Mañana más.'],
  worried: ['Se acaba el día… ¡tu racha te espera!', 'Aún estás a tiempo. ¡Uno rápido y salvamos la racha!'],
  rest: ['Hoy no toca nada fijo. ¡Disfruta del descanso!', 'Día libre. Recarga pilas.'],
}

function pick(list: string[], seed: string): string {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) | 0
  return list[Math.abs(hash) % list.length]
}

export function mascotMood(input: MascotInput): { mood: MascotMood; text: string } {
  const { hasHabits, total, done, streak, hour, date } = input
  let mood: MascotMood
  if (!hasHabits) mood = 'new'
  else if (total === 0) mood = 'rest'
  else if (done >= total) mood = 'party'
  else if (hour >= 20 && streak > 0 && done / total < 0.7) mood = 'worried'
  else if (done / total >= 0.7) mood = 'proud'
  else if (done > 0) mood = 'cheer'
  else if (hour < 9) mood = 'sleepy'
  else mood = 'hello'

  let text = pick(LINES[mood], `${date}-${mood}`)
  if (mood === 'worried') text = `${text} (${streak} ${streak === 1 ? 'día' : 'días'})`
  return { mood, text }
}

// Clip de reposo de Xeno en Inicio según cómo va tu día (catálogo en features/mascot/xenoAnimations.ts)
export const MOOD_POSE: Record<MascotMood, XenoClip> = {
  new: 'firstHabit', // aún sin hábitos: marca su primer hábito
  sleepy: 'drowsy', // antes de las 9: se balancea con sueño
  hello: 'breathe',
  cheer: 'idle',
  proud: 'checklist', // casi todo hecho
  party: 'jump', // día completo
  worried: 'flameShield', // se acaba el día con la racha en juego: protege la hoguera (ánimo, no reproche)
  rest: 'readCalm', // día libre: lee tranquilo
}

/** Pose de Inicio: con racha, el día completo se celebra bailando con la llama. */
export function homePose(mood: MascotMood, streak: number): XenoClip {
  if (mood === 'party' && streak > 0) return 'flameDance'
  return MOOD_POSE[mood]
}

/**
 * Gestos ocasionales de Xeno en Inicio (de vez en cuando, nunca mientras usas la app).
 * Con racha, juega con su llama; por la mañana o de noche, bosteza; con la racha en peligro, protege la llama.
 */
export function homePersonality(mood: MascotMood, streak: number, hour: number): XenoClip[] {
  if (mood === 'worried') return ['flameWind', 'flameWindHug', 'blink']
  if (mood === 'sleepy') return ['yawn', 'blink']
  const gestures: XenoClip[] = ['blink', 'look', 'jumpShadow']
  if (streak > 0) gestures.push('flameHug', 'flameDiscover', 'flameMagic', 'flameSpark', 'flamePeek', 'flameHide', 'flameRun', 'flameDefend')
  if (hour < 10 || hour >= 22) gestures.push('yawn')
  return gestures
}

const REACTIONS = ['¡Uno menos!', '¡Eso es!', '¡Bien hecho!', '¡Sumando!', '¡Así se hace!', '¡Me encanta verte así!']

/**
 * Lo que dice Xeno justo al completar un hábito (unos segundos).
 * null si el día ya está completo (eso lo celebra el ánimo "party" con confeti).
 */
export function reactionFor(done: number, total: number, seed: string): string | null {
  if (total <= 0 || done >= total) return null
  const left = total - done
  if (left === 1) return '¡Solo te queda uno! Ya casi.'
  if (done === 1) return '¡Primero hecho! Lo más difícil ya está.'
  return pick(REACTIONS, `${seed}-${done}`)
}
