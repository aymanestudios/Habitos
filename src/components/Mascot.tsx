// Xeno, la mascota de Progress&Go (public/xeno). Decorativo: el texto de al lado ya lo dice todo (aria-hidden).
//
// Cómo se pinta, para que sea rápido y nunca parpadee:
//   1) Siempre hay debajo el fotograma estático del clip (pesa ~20 KB y sale al instante).
//   2) Solo si Xeno se ve en pantalla y no está activado "reducir movimiento", encima va el clip animado.
//      Cuando el animado ya está cargado, el estático se oculta (así no se ven dos Xeno superpuestos).
//   3) Si sale de la pantalla, se quita el animado: el navegador deja de decodificar fotogramas.
// La caja tiene siempre la misma proporción (todos los clips comparten encuadre): cambiar de clip no mueve nada.
//
// Dónde sale cada clip (ver features/mascot/xenoAnimations.ts para el catálogo completo):
//   idle → reposo · sleep → dormido / nada pendiente · checklist → hábitos · trophy → logros
//   jump → alegría · wave → saludo / amigos · read → resumen y estadísticas · calm → ánimo · magic → recompensas y nivel

import { useEffect, useRef, useState } from 'react'
import { CLIPS, CLIP_SIZE } from '@/features/mascot/xenoClips'
import type { XenoClip } from '@/features/mascot/xenoClips'
import { useOnScreen, useReducedMotion } from '@/features/mascot/visibility'

export type MascotPose = XenoClip

type Props = {
  className?: string
  pose?: MascotPose
  /** Solo el fotograma estático (p. ej. mientras otra capa reproduce una reacción encima). */
  still?: boolean
  /** Vueltas seguidas antes de descansar (quieto) unos segundos. 0 = sin descanso (por defecto: siempre se mueve). */
  rounds?: number
  /** Movimiento suave continuo (flotar/respirar a 60 fps) encima del clip. Por defecto, sí. */
  float?: boolean
}

// Descanso entre tandas: varía para que no parezca un bucle mecánico
function restMs(): number {
  return 5000 + Math.round(Math.random() * 7000)
}

export function Mascot({ className = 'h-32', pose = 'idle', still = false, rounds = 0, float = true }: Props) {
  const box = useRef<HTMLSpanElement>(null)
  const visible = useOnScreen(box)
  const reduce = useReducedMotion()
  const clip = CLIPS[pose]
  const [resting, setResting] = useState(false)
  const animate = !still && visible && !reduce && !resting
  const [ready, setReady] = useState<string | null>(null) // src del animado que ya está cargado
  useEffect(() => {
    if (!animate) setReady(null)
  }, [animate])
  const animatedShown = animate && ready === clip.src

  // Tandas: N vueltas del clip (desde que está cargado) → descanso quieto → otra vez.
  useEffect(() => {
    if (!animatedShown || rounds <= 0) return
    const timer = window.setTimeout(() => setResting(true), clip.ms * rounds)
    return () => window.clearTimeout(timer)
  }, [animatedShown, rounds, clip.ms])
  useEffect(() => {
    if (!resting) return
    const timer = window.setTimeout(() => setResting(false), restMs())
    return () => window.clearTimeout(timer)
  }, [resting])

  return (
    <span
      ref={box}
      aria-hidden="true"
      className={`relative inline-block select-none align-bottom ${float && visible ? 'xeno-alive' : ''} ${className}`}
      style={{ aspectRatio: `${CLIP_SIZE.width} / ${CLIP_SIZE.height}` }}
    >
      <img
        src={clip.still}
        alt=""
        width={CLIP_SIZE.width}
        height={CLIP_SIZE.height}
        draggable={false}
        className={`absolute inset-0 h-full w-full ${animatedShown ? 'invisible' : ''}`}
      />
      {animate && (
        <img
          key={clip.src}
          src={clip.src}
          alt=""
          width={CLIP_SIZE.width}
          height={CLIP_SIZE.height}
          decoding="async"
          draggable={false}
          onLoad={() => setReady(clip.src)}
          className={`absolute inset-0 h-full w-full ${animatedShown ? '' : 'invisible'}`}
        />
      )}
    </span>
  )
}

/** Solo el fotograma estático, sin hooks (para pantallas de error, donde React puede estar a medias). */
export function mascotStill(pose: MascotPose): string {
  return CLIPS[pose].still
}
