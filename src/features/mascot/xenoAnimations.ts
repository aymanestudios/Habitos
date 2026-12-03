// Registro de animaciones de Xeno. TypeScript puro: es la "fuente de verdad" de qué clips hay, para qué
// sirven, qué los activa, su prioridad, si se precargan y qué pasa con "reducir movimiento".
// Lo leen las pruebas y docs/XENO.md. Para añadir un clip: scripts/xeno-build.py + una línea en USES.

import { CLIPS } from './xenoClips'
import type { XenoClip } from './xenoClips'
import { durationOf, MASCOT_STATES } from './mascotStates'
import type { MascotState, Priority } from './mascotStates'

export type ClipKind = 'reposo' | 'gesto' | 'reacción' | 'celebración'

type Use = {
  kind: ClipKind
  /** Dónde sale como pose (en bucle) o en qué escena. */
  where: string[]
}

// Dónde y cómo se usa cada clip. Los EVENTOS se calculan solos a partir de MASCOT_STATES (ver registry()).
export const USES: Record<XenoClip, Use> = {
  idle: { kind: 'reposo', where: ['Inicio (día empezado)'] },
  breathe: { kind: 'reposo', where: ['Inicio (por defecto)', 'Perfil', 'pose de reposo por defecto'] },
  blink: { kind: 'gesto', where: ['Gesto de personalidad (Inicio, Perfil)'] },
  look: { kind: 'gesto', where: ['Gesto de personalidad (Inicio, Perfil, Estadísticas)'] },
  yawn: { kind: 'gesto', where: ['Gesto por la mañana/noche en Inicio', 'Hábitos de dormir'] },
  drowsy: { kind: 'reposo', where: ['Inicio antes de las 9:00'] },
  sleep: { kind: 'reposo', where: ['Recordatorios sin nada pendiente'] },
  checklist: { kind: 'reposo', where: ['Inicio (casi completo)'] },
  checklistAppear: { kind: 'reposo', where: ['Hábitos sin hábitos'] },
  checklistPencil: { kind: 'gesto', where: ['Gesto en Hábitos y Recordatorios', 'Hábitos de escribir/planificar', 'Tu día: hábitos (día normal)'] },
  checklistHug: { kind: 'gesto', where: ['Gesto en Hábitos'] },
  checklistCrown: { kind: 'celebración', where: ['Ventana de día completo'] },
  checkMark: { kind: 'reacción', where: [] },
  showChecklist: { kind: 'reposo', where: ['Tu día: hábitos'] },
  writeTasks: { kind: 'reposo', where: ['Recordatorios (cabecera)', 'Gesto en Hábitos'] },
  plan: { kind: 'reposo', where: ['Hábitos (cabecera)', 'Tutorial: ¿qué es Xenow?'] },
  firstHabit: { kind: 'reposo', where: ['Inicio sin hábitos'] },
  habitDone: { kind: 'reacción', where: [] },
  clap: { kind: 'reacción', where: [] },
  thumbsUp: { kind: 'reacción', where: ['Tu día: cierre normal'] },
  water: { kind: 'reacción', where: ['Hábitos de agua'] },
  jump: { kind: 'reposo', where: ['Inicio (día completo sin racha)', 'Aviso de día completo'] },
  runAcross: { kind: 'reacción', where: ['Hábitos de correr/caminar/pasos'] },
  read: { kind: 'reposo', where: ['Tu día: saludo', 'Aviso de Tu día', 'Historial de días'] },
  readCalm: { kind: 'reposo', where: ['Inicio en día libre'] },
  readLearn: { kind: 'reposo', where: ['Estadísticas (cabecera)', 'Hábitos de leer'] },
  readFlame: { kind: 'gesto', where: ['Gesto en Estadísticas'] },
  laptop: { kind: 'gesto', where: ['Gesto en Recordatorios'] },
  laptopDone: { kind: 'reacción', where: ['Hábitos de estudiar/trabajar'] },
  focus: { kind: 'reacción', where: ['Hábitos de dejar el móvil'] },
  clean: { kind: 'reacción', where: ['Hábitos de ordenar/limpiar'] },
  calm: { kind: 'reacción', where: [] },
  magic: { kind: 'reposo', where: ['Tu día: XP cuando subiste de nivel'] },
  coin: { kind: 'reacción', where: ['Tu día: XP sin subir de nivel'] },
  levelUp: { kind: 'celebración', where: ['Ventana de nivel', 'Tutorial: demo de subir de nivel'] },
  jumpJoy: { kind: 'reacción', where: ['Ventana de reto completado (reposo)'] },
  jumpLand: { kind: 'reacción', where: [] },
  jumpSparkle: { kind: 'reacción', where: [] },
  jumpStars: { kind: 'reacción', where: ['Tu día: cierre de un buen día'] },
  jumpWink: { kind: 'reacción', where: ['Gesto en Amigos'] },
  jumpBoost: { kind: 'reacción', where: ['Hábitos de gimnasio/ejercicio'] },
  jumpShadow: { kind: 'gesto', where: ['Gesto en Inicio'] },
  flameDance: { kind: 'reposo', where: ['Inicio (día completo con racha)', 'Tutorial: racha de 7 días', 'Presentación de Xenow (escena 3)'] },
  flameMagic: { kind: 'gesto', where: ['Gesto en Inicio con racha'] },
  flameStar: { kind: 'reposo', where: ['Tu día: nuevo récord de racha'] },
  flameRecover: { kind: 'reacción', where: ['Tu día: día flojo (ánimo)', 'Tu día: sin racha'] },
  flameDiscover: { kind: 'gesto', where: ['Gesto en Inicio con racha'] },
  flameHug: { kind: 'reposo', where: ['Tu día: racha', 'Gesto en Inicio con racha'] },
  flameDefend: { kind: 'gesto', where: ['Gesto en Inicio con racha'] },
  flameRun: { kind: 'gesto', where: ['Gesto en Inicio con racha'] },
  flameHide: { kind: 'gesto', where: ['Gesto en Inicio con racha'] },
  flamePeek: { kind: 'gesto', where: ['Gesto en Inicio con racha'] },
  flameTracks: { kind: 'gesto', where: ['Gesto en Estadísticas'] },
  flameSpark: { kind: 'gesto', where: ['Gesto en Inicio con racha'] },
  flameShield: { kind: 'reposo', where: ['Inicio: racha en peligro por la noche'] },
  flameWind: { kind: 'gesto', where: ['Gesto con racha en peligro'] },
  flameWindHug: { kind: 'gesto', where: ['Gesto con racha en peligro'] },
  wave: { kind: 'reposo', where: ['Login', 'Amigos (cabecera y sin amigos)', 'Tutorial: bienvenida (saludo)', 'Presentación de Xenow (escena 1)', 'Gesto en Perfil'] },
  highFive: { kind: 'celebración', where: ['Ventana de reto completado', 'Tu día: reto completado', 'Tutorial: amigos y retos (demos)'] },
  challenge: { kind: 'reposo', where: ['Retos en equipo (cabecera y vacío)', 'Tu día: retos en marcha'] },
  cheer: { kind: 'reacción', where: ['Login tras registrarse', 'Gesto en Amigos', 'Tutorial: bienvenida (se emociona)', 'Presentación de Xenow (escena 2)'] },
  surprise: { kind: 'reposo', where: ['Retos: tienes una invitación'] },
  wonder: { kind: 'gesto', where: ['Gesto en Logros'] },
  wonderHead: { kind: 'gesto', where: ['Gesto en Logros'] },
  curious: { kind: 'reposo', where: ['Estadísticas vacías'] },
  clumsy: { kind: 'reposo', where: ['Error de carga', 'Pantalla de error'] },
  trophy: { kind: 'celebración', where: ['Retos relámpago (Inicio)', 'Ventana de logro especial (reposo)'] },
  trophyGet: { kind: 'reposo', where: ['Logros (tarjeta de resumen)'] },
  chestStar: { kind: 'reacción', where: ['Logros sin ninguno todavía', 'Tutorial: logros'] },
  chestGem: { kind: 'celebración', where: [] },
  chestLegend: { kind: 'celebración', where: ['Ventana de logro legendario'] },
  crown: { kind: 'celebración', where: ['Ventana de nivel importante (5, 10, 15…)', 'Tu día: cierre de un gran día', 'Tutorial: gran final'] },
}

// Qué activa cada estado (texto para el registro y la documentación)
export const STATE_EVENTS: Record<MascotState, string> = {
  idle: 'Reposo (sin eventos)',
  personality: 'Gesto ocasional en reposo (22–45 s, nunca si estás tocando la app)',
  happy: 'XP < 25 confirmado por el servidor (hábito sin animación propia)',
  habit: 'Hábito completado con animación propia por su nombre (agua, leer, correr…)',
  excited: 'XP ≥ 25 de golpe',
  welcome: 'Entrar en la app (1 vez por sesión) y empezar "Tu día"',
  encourage: 'Cierre de un día flojo en "Tu día" (ánimo, nunca castigo)',
  taskDone: 'Completar un recordatorio',
  teamProgress: 'Aportación confirmada de tu compañero/a',
  teamMilestone: 'Tu aportación hace pasar el reto del 25/50/75 %',
  teamAccepted: 'Aceptas un reto en equipo',
  friendAdded: 'Aceptas una solicitud de amistad',
  celebrate: 'Día completo (1 vez por día y dispositivo)',
  reward: 'Logro común nuevo',
  rewardRare: 'Logro especial o épico nuevo',
  rewardLegend: 'Logro legendario nuevo',
  achievement: 'Insignia especial (ventana)',
  levelUp: 'Subida de nivel (1 vez por nivel y dispositivo)',
  bigLevel: 'Nivel importante: múltiplo de 5',
  teamSuccess: 'Reto en equipo completado (servidor)',
  oops: 'Error de conexión al cargar',
}

// Clips que alguna pantalla precarga (con el navegador libre) porque son la reacción probable allí:
// Inicio → habitDone, jumpJoy, checklistCrown · Recordatorios → laptopDone · Amigos → highFive · Retos → clap, jumpSparkle.
// Además, cada Xeno carga siempre su propia pose de reposo. El resto se descarga solo cuando se usa.
export const PRELOADED: XenoClip[] = ['habitDone', 'jumpJoy', 'checklistCrown', 'laptopDone', 'highFive', 'clap', 'jumpSparkle']

export type ClipEntry = {
  id: XenoClip
  file: string // GIF oficial de origen
  label: string // qué se ve
  kind: ClipKind
  ms: number // duración real de una vuelta
  frames: number
  loop: 'bucle (reposo)' | 'una vez por evento' | 'una vez (gesto)'
  priority: Priority
  events: string[]
  returnsTo: string
  preload: boolean
  reducedMotion: string
}

/** Ficha completa de cada clip (calculada: eventos y prioridad salen de MASCOT_STATES). */
export function registry(): ClipEntry[] {
  return (Object.keys(USES) as XenoClip[]).map((id) => {
    const use = USES[id]
    const states = (Object.keys(MASCOT_STATES) as MascotState[]).filter((state) => MASCOT_STATES[state].clips.includes(id))
    const priority = states.reduce<Priority>((max, state) => (MASCOT_STATES[state].priority > max ? MASCOT_STATES[state].priority : max), 1)
    return {
      id,
      file: CLIPS[id].file,
      label: CLIPS[id].label,
      kind: use.kind,
      ms: CLIPS[id].ms,
      frames: CLIPS[id].frames,
      loop: use.kind === 'reposo' ? 'bucle (reposo)' : use.kind === 'gesto' ? 'una vez (gesto)' : 'una vez por evento',
      priority,
      events: [...states.map((state) => `${STATE_EVENTS[state]} (${durationOf(state, id)} ms)`), ...use.where],
      returnsTo: use.kind === 'reposo' ? '— (es el reposo)' : 'reposo de la pantalla (fundido de 180 ms)',
      preload: PRELOADED.includes(id),
      reducedMotion: 'fotograma estático (sin animar)',
    }
  })
}

/** Catálogo original de 40 animaciones pedidas → qué clip oficial las cubre ahora. */
export type AnimationStatus = 'lista' | 'alternativa' | 'preparada' | 'pendiente'
export type XenoAnimation = { n: number; name: string; status: AnimationStatus; clips: XenoClip[]; trigger: string }

export const XENO_ANIMATIONS: XenoAnimation[] = [
  { n: 1, name: 'Idle normal', status: 'lista', clips: ['breathe', 'idle'], trigger: 'Reposo en todas las pantallas' },
  { n: 2, name: 'Parpadeo', status: 'lista', clips: ['blink'], trigger: 'Gesto de personalidad' },
  { n: 3, name: 'Mirada curiosa', status: 'lista', clips: ['look'], trigger: 'Gesto de personalidad' },
  { n: 4, name: 'Estiramiento', status: 'alternativa', clips: ['yawn'], trigger: 'No hay clip de estirarse: bostezo (mañana/noche)' },
  { n: 5, name: 'Dormido', status: 'lista', clips: ['sleep', 'drowsy'], trigger: 'Recordatorios vacíos; Inicio de madrugada' },
  { n: 6, name: 'Hábito completado', status: 'lista', clips: ['habitDone', 'thumbsUp', 'jumpJoy', 'clap', 'checkMark', 'jumpLand'], trigger: 'XP confirmado por marcar un hábito' },
  { n: 7, name: 'Varios hábitos completados', status: 'lista', clips: ['checklist'], trigger: 'Reposo de Inicio cuando llevas el 70 %' },
  { n: 8, name: 'Todos los hábitos completados', status: 'lista', clips: ['checklistCrown', 'trophy'], trigger: 'Día completo' },
  { n: 9, name: 'Crear primer hábito', status: 'lista', clips: ['firstHabit', 'checklistAppear'], trigger: 'Inicio/Hábitos sin hábitos' },
  { n: 10, name: 'Crear nuevo hábito', status: 'lista', clips: ['plan'], trigger: 'Cabecera de Hábitos' },
  { n: 11, name: 'Objetivo importante', status: 'lista', clips: ['checklistCrown'], trigger: 'Día completo' },
  { n: 12, name: 'Ánimo tras día difícil', status: 'lista', clips: ['flameRecover', 'cheer', 'calm'], trigger: 'Tu día flojo; Inicio cuando se acaba el día' },
  { n: 13, name: 'Ganar XP', status: 'lista', clips: ['habitDone', 'jumpJoy', 'thumbsUp'], trigger: 'XP < 25' },
  { n: 14, name: 'Ganar mucho XP', status: 'lista', clips: ['jumpStars', 'jumpBoost', 'jumpSparkle', 'coin'], trigger: 'XP ≥ 25' },
  { n: 15, name: 'Subir de nivel', status: 'lista', clips: ['levelUp'], trigger: 'Nivel nuevo (servidor)' },
  { n: 16, name: 'Nivel importante', status: 'lista', clips: ['crown'], trigger: 'Nivel múltiplo de 5' },
  { n: 17, name: 'Conseguir una recompensa', status: 'lista', clips: ['chestStar', 'coin'], trigger: 'Logro común' },
  { n: 18, name: 'Recompensa especial', status: 'lista', clips: ['chestGem', 'chestLegend'], trigger: 'Logro especial/épico/legendario' },
  { n: 19, name: 'Iniciar una racha', status: 'lista', clips: ['flameDiscover'], trigger: 'Gesto en Inicio con racha' },
  { n: 20, name: 'Mantener una racha', status: 'lista', clips: ['flameHug', 'flameDance'], trigger: 'Inicio con racha; Tu día' },
  { n: 21, name: 'Hito de racha', status: 'lista', clips: ['flameStar'], trigger: 'Tu día con nuevo récord' },
  { n: 22, name: 'Racha compartida', status: 'preparada', clips: ['highFive'], trigger: 'La app no tiene evento de racha compartida' },
  { n: 23, name: 'Gran récord de constancia', status: 'lista', clips: ['flameStar'], trigger: 'Tu día con nuevo récord' },
  { n: 24, name: 'Solicitud de amistad recibida', status: 'preparada', clips: ['surprise'], trigger: 'Solo se sabe consultando datos: no se anima por consultas' },
  { n: 25, name: 'Nueva amistad confirmada', status: 'lista', clips: ['highFive'], trigger: 'Aceptas una solicitud' },
  { n: 26, name: 'Invitación a un reto', status: 'lista', clips: ['surprise'], trigger: 'Pose de Retos mientras tienes una invitación' },
  { n: 27, name: 'Progreso en reto conjunto', status: 'lista', clips: ['clap', 'jumpWink', 'jumpSparkle', 'jumpStars'], trigger: 'Aportación del compañero/a; pasar del 25/50/75 %' },
  { n: 28, name: 'Reto cooperativo completado', status: 'lista', clips: ['highFive'], trigger: 'Reto completado (servidor)' },
  { n: 29, name: 'Muy feliz', status: 'lista', clips: ['jumpStars', 'cheer'], trigger: 'Mucho XP; registro' },
  { n: 30, name: 'Sorprendido', status: 'lista', clips: ['surprise', 'wonder'], trigger: 'Invitación a reto; gesto en Logros' },
  { n: 31, name: 'Confundido', status: 'alternativa', clips: ['clumsy'], trigger: 'No hay "confundido": se usa el tropiezo en errores' },
  { n: 32, name: 'Motivador', status: 'lista', clips: ['cheer', 'thumbsUp'], trigger: 'Registro; cierre de Tu día' },
  { n: 33, name: 'Cansado', status: 'lista', clips: ['drowsy', 'yawn'], trigger: 'Inicio de madrugada' },
  { n: 34, name: 'Curioso', status: 'lista', clips: ['curious', 'look', 'readLearn'], trigger: 'Estadísticas' },
  { n: 35, name: 'Cariñoso', status: 'lista', clips: ['flameHug', 'checklistHug'], trigger: 'Gestos y Tu día' },
  { n: 36, name: 'Bienvenida', status: 'lista', clips: ['wave'], trigger: 'Entrar (1 vez por sesión), login' },
  { n: 37, name: 'Onboarding', status: 'lista', clips: ['wave', 'checklist', 'levelUp', 'flameDance', 'highFive', 'trophyGet', 'readLearn', 'crown'], trigger: 'Un clip distinto por paso' },
  { n: 38, name: 'Resumen diario', status: 'lista', clips: ['read', 'showChecklist', 'coin', 'flameHug', 'highFive', 'crown'], trigger: 'Un clip por escena de Tu día' },
  { n: 39, name: 'Logro especial', status: 'lista', clips: ['trophyGet', 'chestGem', 'chestLegend'], trigger: 'Ventana de logro' },
  { n: 40, name: 'Gran celebración', status: 'lista', clips: ['crown', 'highFive'], trigger: 'Nivel importante; reto completado' },
]

export function countByStatus(): Record<AnimationStatus, number> {
  const counts: Record<AnimationStatus, number> = { lista: 0, alternativa: 0, preparada: 0, pendiente: 0 }
  for (const animation of XENO_ANIMATIONS) counts[animation.status] += 1
  return counts
}
