// Catálogo de las 40 animaciones de Xeno. TypeScript puro: es la "fuente de verdad" de qué existe,
// con qué clip oficial se reproduce, qué lo dispara y qué falta. Lo leen las pruebas y docs/XENO.md.
//
// Estados:
//   'lista'       → tiene clip oficial propio y está conectada a un evento real.
//   'alternativa' → está conectada, pero usa un clip oficial pensado para otra cosa (falta su clip propio).
//   'preparada'   → tiene clip asignado, pero la app aún no emite ese evento (no se reproduce todavía).
//   'pendiente'   → falta el clip oficial y no hay uno que encaje sin cambiar el sentido: no se reproduce.
// Nunca se inventan dibujos: si falta un clip, se usa otro oficial o no se reproduce nada.

import type { XenoClip } from './xenoClips'
import type { MascotState, Priority } from './mascotStates'

export type AnimationStatus = 'lista' | 'alternativa' | 'preparada' | 'pendiente'

export type XenoAnimation = {
  n: number
  name: string
  group: 'Reposo' | 'Hábitos' | 'XP y niveles' | 'Rachas' | 'Amigos y retos' | 'Emociones' | 'Momentos especiales'
  status: AnimationStatus
  clip: XenoClip | null // clip oficial que se ve (null = ninguno)
  state: MascotState | null // estado del controlador que la reproduce
  priority: Priority
  trigger: string // qué evento real la dispara (o por qué no)
}

export const XENO_ANIMATIONS: XenoAnimation[] = [
  // A. Reposo
  { n: 1, name: 'Idle normal', group: 'Reposo', status: 'lista', clip: 'idle', state: 'idle', priority: 0, trigger: 'Xeno visible sin nada que hacer (Inicio y resto de pantallas)' },
  { n: 2, name: 'Parpadeo', group: 'Reposo', status: 'pendiente', clip: null, state: null, priority: 0, trigger: 'Falta clip propio (el reposo ya incluye un gesto de ojos cerrados)' },
  { n: 3, name: 'Mirada curiosa', group: 'Reposo', status: 'pendiente', clip: null, state: null, priority: 0, trigger: 'Falta clip' },
  { n: 4, name: 'Estiramiento', group: 'Reposo', status: 'pendiente', clip: null, state: null, priority: 0, trigger: 'Falta clip' },
  { n: 5, name: 'Dormido', group: 'Reposo', status: 'lista', clip: 'sleep', state: 'sleepy', priority: 0, trigger: 'Ánimo "dormido/descanso" en Inicio, Recordatorios sin nada pendiente, pantallas de error' },
  // B. Hábitos
  { n: 6, name: 'Hábito completado', group: 'Hábitos', status: 'lista', clip: 'jump', state: 'happy', priority: 1, trigger: 'El servidor confirma XP por marcar un hábito' },
  { n: 7, name: 'Varios hábitos completados', group: 'Hábitos', status: 'preparada', clip: 'checklist', state: 'checklist', priority: 1, trigger: 'Sin evento propio todavía (cada hábito usa la 06)' },
  { n: 8, name: 'Todos los hábitos completados', group: 'Hábitos', status: 'alternativa', clip: 'trophy', state: 'celebrate', priority: 2, trigger: 'Día completo (una vez por día y dispositivo)' },
  { n: 9, name: 'Crear primer hábito', group: 'Hábitos', status: 'lista', clip: 'wave', state: 'welcome', priority: 1, trigger: 'Pantalla sin hábitos (Inicio y Hábitos): saluda al aparecer' },
  { n: 10, name: 'Crear nuevo hábito', group: 'Hábitos', status: 'lista', clip: 'checklist', state: 'checklist', priority: 1, trigger: 'Reposo de Xeno en Inicio mientras vas con tus hábitos' },
  { n: 11, name: 'Objetivo importante alcanzado', group: 'Hábitos', status: 'preparada', clip: 'trophy', state: 'celebrate', priority: 2, trigger: 'La app no tiene "objetivos importantes" aparte del día completo' },
  { n: 12, name: 'Ánimo tras un día difícil', group: 'Hábitos', status: 'lista', clip: 'calm', state: 'encourage', priority: 1, trigger: 'Ánimo "preocupado" en Inicio y cierre flojo de "Tu día" (nunca castigo)' },
  // C. XP y niveles
  { n: 13, name: 'Ganar XP', group: 'XP y niveles', status: 'alternativa', clip: 'jump', state: 'happy', priority: 1, trigger: 'XP > 0 confirmado por el servidor (mismo clip que la 06)' },
  { n: 14, name: 'Ganar mucho XP', group: 'XP y niveles', status: 'alternativa', clip: 'jump', state: 'excited', priority: 1, trigger: 'XP ≥ 25 de golpe: salto doble' },
  { n: 15, name: 'Subir de nivel', group: 'XP y niveles', status: 'alternativa', clip: 'magic', state: 'levelUp', priority: 3, trigger: 'Nivel nuevo del servidor (una vez por dispositivo): ventana de nivel' },
  { n: 16, name: 'Nivel importante', group: 'XP y niveles', status: 'alternativa', clip: 'magic', state: 'bigLevel', priority: 3, trigger: 'Nivel múltiplo de 5 (5, 10, 15…): entrada más grande y más vueltas' },
  { n: 17, name: 'Conseguir una recompensa', group: 'XP y niveles', status: 'lista', clip: 'magic', state: 'reward', priority: 2, trigger: 'Logro/insignia común o rara nueva del servidor' },
  { n: 18, name: 'Recompensa especial', group: 'XP y niveles', status: 'alternativa', clip: 'trophy', state: 'achievement', priority: 2, trigger: 'Logro épico o legendario nuevo' },
  // D. Rachas
  { n: 19, name: 'Iniciar una racha', group: 'Rachas', status: 'preparada', clip: 'jump', state: 'happy', priority: 1, trigger: 'La app aún no avisa de eventos de racha (sin tocar reglas)' },
  { n: 20, name: 'Mantener una racha', group: 'Rachas', status: 'preparada', clip: 'jump', state: 'happy', priority: 1, trigger: 'Ídem' },
  { n: 21, name: 'Hito de racha', group: 'Rachas', status: 'preparada', clip: 'trophy', state: 'celebrate', priority: 2, trigger: 'Ídem (usar los hitos reales de fireRules)' },
  { n: 22, name: 'Racha compartida', group: 'Rachas', status: 'preparada', clip: 'jump', state: 'teamProgress', priority: 1, trigger: 'Ídem' },
  { n: 23, name: 'Gran récord de constancia', group: 'Rachas', status: 'preparada', clip: 'trophy', state: 'achievement', priority: 2, trigger: 'Ídem (hoy sale como logro si el servidor lo concede)' },
  // E. Amigos y retos
  { n: 24, name: 'Solicitud de amistad recibida', group: 'Amigos y retos', status: 'preparada', clip: 'wave', state: 'welcome', priority: 1, trigger: 'Solo se sabe al consultar datos: no se anima por consultas' },
  { n: 25, name: 'Nueva amistad confirmada', group: 'Amigos y retos', status: 'preparada', clip: 'jump', state: 'happy', priority: 1, trigger: 'Con amigos ya no se muestra Xeno en Amigos' },
  { n: 26, name: 'Invitación a un reto', group: 'Amigos y retos', status: 'preparada', clip: 'wave', state: 'welcome', priority: 1, trigger: 'Ídem que la 24' },
  { n: 27, name: 'Progreso en reto conjunto', group: 'Amigos y retos', status: 'alternativa', clip: 'jump', state: 'teamProgress', priority: 1, trigger: 'Aviso confirmado de aportación de tu compañero/a (una vez)' },
  { n: 28, name: 'Reto cooperativo completado', group: 'Amigos y retos', status: 'alternativa', clip: 'jump', state: 'teamSuccess', priority: 3, trigger: 'Reto completado (servidor): ventana de equipo' },
  // F. Emociones
  { n: 29, name: 'Muy feliz', group: 'Emociones', status: 'lista', clip: 'jump', state: 'excited', priority: 1, trigger: 'Reutilizada: mucho XP, ánimo "fiesta" en Inicio' },
  { n: 30, name: 'Sorprendido', group: 'Emociones', status: 'pendiente', clip: null, state: null, priority: 1, trigger: 'Falta clip' },
  { n: 31, name: 'Confundido', group: 'Emociones', status: 'pendiente', clip: null, state: null, priority: 1, trigger: 'Falta clip' },
  { n: 32, name: 'Motivador', group: 'Emociones', status: 'alternativa', clip: 'checklist', state: 'checklist', priority: 1, trigger: 'Inicio con hábitos pendientes, onboarding de hábitos' },
  { n: 33, name: 'Cansado', group: 'Emociones', status: 'alternativa', clip: 'sleep', state: 'sleepy', priority: 0, trigger: 'Ánimo "dormido" (mismo clip que la 05)' },
  { n: 34, name: 'Curioso', group: 'Emociones', status: 'lista', clip: 'read', state: 'curious', priority: 0, trigger: 'Estadísticas, historial de días' },
  { n: 35, name: 'Cariñoso', group: 'Emociones', status: 'alternativa', clip: 'calm', state: 'encourage', priority: 1, trigger: 'Mismo clip que la 12' },
  // G. Momentos especiales
  { n: 36, name: 'Bienvenida', group: 'Momentos especiales', status: 'lista', clip: 'wave', state: 'welcome', priority: 1, trigger: 'Entrar en la app: una vez por sesión' },
  { n: 37, name: 'Onboarding', group: 'Momentos especiales', status: 'alternativa', clip: 'wave', state: null, priority: 1, trigger: 'Guía del tutorial (cada paso usa el clip de su tema)' },
  { n: 38, name: 'Resumen diario', group: 'Momentos especiales', status: 'lista', clip: 'read', state: 'curious', priority: 1, trigger: 'Abrir "Tu día" (opcional, una vez por día)' },
  { n: 39, name: 'Logro especial', group: 'Momentos especiales', status: 'lista', clip: 'trophy', state: 'achievement', priority: 2, trigger: 'Logro épico/legendario y página de Logros' },
  { n: 40, name: 'Gran celebración', group: 'Momentos especiales', status: 'pendiente', clip: null, state: null, priority: 3, trigger: 'Falta el clip "más espectacular" (hoy los niveles importantes usan la 16)' },
]

export function countByStatus(): Record<AnimationStatus, number> {
  const counts: Record<AnimationStatus, number> = { lista: 0, alternativa: 0, preparada: 0, pendiente: 0 }
  for (const animation of XENO_ANIMATIONS) counts[animation.status] += 1
  return counts
}
