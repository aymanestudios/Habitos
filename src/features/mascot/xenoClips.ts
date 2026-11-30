// Las animaciones oficiales de Xeno (public/xeno). TypeScript puro.
//
// Cada clip es un WebP animado SIN PÉRDIDA hecho a partir de los GIF oficiales (mismos píxeles y colores,
// transparencia conservada, ~25 % más ligero) + un fotograma estático (`still`) para cargar al instante,
// para cuando la mascota no se ve y para "reducir movimiento".
// Todos comparten el mismo encuadre (382×406): Xeno mide siempre lo mismo y apoya los pies en el mismo sitio,
// así cambiar de clip no mueve nada de la página.

export type XenoClip = 'idle' | 'jump' | 'wave' | 'checklist' | 'trophy' | 'magic' | 'read' | 'calm' | 'sleep'

export type ClipInfo = { src: string; still: string; ms: number; label: string }

export const CLIP_SIZE = { width: 382, height: 406 }

export const CLIPS: Record<XenoClip, ClipInfo> = {
  idle: { src: '/xeno/xeno-idle.webp', still: '/xeno/xeno-idle-still.webp', ms: 1260, label: 'Reposo alegre (se balancea)' },
  jump: { src: '/xeno/xeno-jump.webp', still: '/xeno/xeno-jump-still.webp', ms: 900, label: 'Salto de alegría' },
  wave: { src: '/xeno/xeno-wave.webp', still: '/xeno/xeno-wave-still.webp', ms: 1080, label: 'Saluda con la mano' },
  checklist: { src: '/xeno/xeno-checklist.webp', still: '/xeno/xeno-checklist-still.webp', ms: 1260, label: 'Lista de tareas con checks' },
  trophy: { src: '/xeno/xeno-trophy.webp', still: '/xeno/xeno-trophy-still.webp', ms: 1170, label: 'Levanta un trofeo' },
  magic: { src: '/xeno/xeno-magic.webp', still: '/xeno/xeno-magic-still.webp', ms: 1080, label: 'Gira con una gema mágica' },
  read: { src: '/xeno/xeno-read.webp', still: '/xeno/xeno-read-still.webp', ms: 1530, label: 'Lee un libro y tiene una idea' },
  calm: { src: '/xeno/xeno-calm.webp', still: '/xeno/xeno-calm-still.webp', ms: 1620, label: 'Medita tranquilo' },
  sleep: { src: '/xeno/xeno-sleep.webp', still: '/xeno/xeno-sleep-still.webp', ms: 1980, label: 'Duerme en un cojín' },
}

export const ALL_CLIPS = Object.keys(CLIPS) as XenoClip[]
