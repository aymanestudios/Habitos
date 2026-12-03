// Bienvenida a Xenow con Xeno: textos y reglas (sin React, se pueden probar solos).
// Todo lo que se explica aquí EXISTE en la app; si una función cambia, cambia también su escena.
// Las demostraciones usan valores de ejemplo: no crean datos, no dan XP y no tocan Supabase.

import type { MascotPose } from '@/components/Mascot'

export type StepId = 'about' | 'habits' | 'xp' | 'streaks' | 'friends' | 'team' | 'rewards' | 'day'

export type TourStep = {
  id: StepId
  tab: string // de qué parte de la app habla
  title: string
  says: string // lo que dice Xeno (bocadillo)
  pose: MascotPose // clip oficial de Xeno en esta escena (xenoAnimations.ts)
  side: 'left' | 'right' // dónde se coloca Xeno
  next: string // texto del botón de avanzar
}

// Escena 1 (bienvenida) y 10 (final) tienen pantalla propia; estas son las 8 del medio.
export const TOUR_STEPS: TourStep[] = [
  {
    id: 'about',
    tab: 'Xenow',
    title: '¡Tu aventura empieza aquí!',
    says: 'En Xenow, cada pequeño esfuerzo cuenta. Podrás organizar tus hábitos, conseguir experiencia, mejorar cada día y compartir tus progresos con tus amigos.',
    pose: 'plan',
    side: 'left',
    next: '¡Enséñame cómo funciona!',
  },
  {
    id: 'habits',
    tab: 'Hábitos',
    title: '¡Pequeños pasos, grandes cambios!',
    says: '¿Quieres leer más, estudiar, entrenar o beber más agua? ¡En Xenow puedes crear tus propios hábitos y avanzar a tu ritmo!',
    pose: 'checklistPencil',
    side: 'right',
    next: 'Siguiente',
  },
  {
    id: 'xp',
    tab: 'XP y niveles',
    title: '¡Tu esfuerzo tiene recompensa!',
    says: 'Cada vez que completes tus objetivos, ganarás experiencia. ¡Y cuanto más progreses, más subirás de nivel!',
    pose: 'coin',
    side: 'left',
    next: 'Siguiente',
  },
  {
    id: 'streaks',
    tab: 'Rachas',
    title: '¡Mantén viva tu llama!',
    says: 'La constancia hace que los pequeños esfuerzos se conviertan en grandes cambios. ¡Cumple tus objetivos y observa cómo crece tu racha!',
    pose: 'flameDiscover',
    side: 'right',
    next: 'Siguiente',
  },
  {
    id: 'friends',
    tab: 'Amigos',
    title: '¡Progresar acompañado es mejor!',
    says: 'En Xenow también puedes añadir amigos, compartir tus avances y motivaros mutuamente.',
    pose: 'jumpWink',
    side: 'left',
    next: 'Siguiente',
  },
  {
    id: 'team',
    tab: 'Retos en equipo',
    title: '¡Juntos podéis conseguir más!',
    says: '¿Y si tú y tu amigo corréis 20 kilómetros entre los dos? ¿O leéis 50 páginas juntos? ¡En Xenow podéis superar retos en equipo!',
    pose: 'challenge',
    side: 'right',
    next: 'Siguiente',
  },
  {
    id: 'rewards',
    tab: 'Logros',
    title: '¡Desbloquea tus logros!',
    says: 'Cada objetivo conseguido puede acercarte a nuevos logros e insignias. ¡Siempre hay algo nuevo por alcanzar!',
    pose: 'chestStar',
    side: 'left',
    next: 'Siguiente',
  },
  {
    id: 'day',
    tab: 'Tu día',
    title: '¡Cada día tiene su historia!',
    says: 'Al terminar el día, podremos ver todo lo que has conseguido. Y si las cosas no han salido como esperabas, ¡mañana seguimos juntos!',
    pose: 'read',
    side: 'right',
    next: '¡Último paso!',
  },
]

// Clips de la bienvenida y del final (y de las reacciones de las demostraciones)
export const WELCOME_POSE: MascotPose = 'wave' // aparece saludando…
export const WELCOME_HAPPY: MascotPose = 'cheer' // …y luego se emociona por conocerte
export const FINAL_POSE: MascotPose = 'crown' // gran celebración final

/** Lo que dice Xeno en la demostración de hábitos después de marcar la casilla. */
export const HABIT_DEMO_DONE = '¿Ves? ¡Ya estás progresando!'

/** Clip que hace Xeno según los días de racha de la demostración (se emociona a medida que crece). */
export function streakDemoPose(days: number): MascotPose {
  if (days >= 30) return 'flameStar'
  if (days >= 7) return 'flameDance'
  if (days >= 3) return 'flameHug'
  return 'flameDiscover'
}

/** Tarjetas del ejemplo de "Tu día" (ilustrativo: se dice que es un ejemplo, no son tus datos). */
export const DAY_DEMO: { label: string; value: string; pose: MascotPose }[] = [
  { label: 'Hábitos completados', value: '4 de 5', pose: 'showChecklist' },
  { label: 'XP conseguido', value: '+65 XP', pose: 'coin' },
  { label: 'Racha', value: '8 días', pose: 'flameHug' },
  { label: 'Tu progreso', value: '¡Mañana seguimos!', pose: 'thumbsUp' },
]

// Pantallas del recorrido: bienvenida (0), las 8 escenas (1-8) y el final (9)
export const TOTAL_SCREENS = TOUR_STEPS.length + 2
export const LAST_SCREEN = TOTAL_SCREENS - 1

export function clampScreen(index: number): number {
  return Math.min(Math.max(index, 0), LAST_SCREEN)
}

/** Escena que corresponde a una pantalla (null en bienvenida y final). */
export function stepAt(screen: number): TourStep | null {
  return screen >= 1 && screen <= TOUR_STEPS.length ? TOUR_STEPS[screen - 1] : null
}

/** Clips que conviene tener ya cargados al llegar a una pantalla (los de la siguiente). */
export function clipsFor(screen: number): MascotPose[] {
  if (screen <= 0) return [WELCOME_POSE, WELCOME_HAPPY]
  if (screen >= LAST_SCREEN) return [FINAL_POSE]
  const step = TOUR_STEPS[screen - 1]
  const extra: Record<StepId, MascotPose[]> = {
    about: [],
    habits: ['jumpJoy'],
    xp: ['levelUp'],
    streaks: ['flameHug', 'flameDance', 'flameStar'],
    friends: ['highFive'],
    team: ['highFive'],
    rewards: ['trophyGet'],
    day: DAY_DEMO.map((card) => card.pose),
  }
  return [step.pose, ...extra[step.id]]
}

// ===== Recordar que ya lo has visto =====
// La verdad está en el servidor (profiles.onboarded_at). En el dispositivo guardamos una copia
// para no preguntar en cada recarga y para cerrar al momento aunque no haya conexión:
//   'done'    → el servidor ya lo sabe
//   'pending' → lo has terminado/saltado aquí, pero falta avisar al servidor (se reintenta)
export type LocalMark = 'done' | 'pending' | null

export function storageKey(userId: string): string {
  return `pg-onboarded:${userId}`
}

export function parseMark(value: string | null): LocalMark {
  return value === 'done' || value === 'pending' ? value : null
}

/** ¿Hay que enseñar el tutorial automáticamente? */
export function shouldShowTour(mark: LocalMark, serverOnboardedAt: string | null | undefined): boolean {
  if (mark) return false // en este dispositivo ya se vio o saltó
  if (serverOnboardedAt === undefined) return false // aún no sabemos: no molestamos mientras carga
  return serverOnboardedAt === null
}
