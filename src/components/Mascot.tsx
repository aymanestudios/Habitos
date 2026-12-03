// Xeno, la mascota de Progress&Go (public/xeno). Decorativo: el texto de al lado ya lo dice todo (aria-hidden).
//
// Cómo se pinta, para que sea rápido y nunca parpadee:
//   1) Una caja cuadrada (el tamaño lo da `className`, p. ej. h-20). Cada clip se coloca dentro con sus datos
//      (xenoClipData.ts): así Xeno mide lo mismo con cualquier clip y no se mueve nada de la página.
//   2) Siempre hay debajo el fotograma estático del clip (~20 KB, sale al instante).
//   3) Solo si Xeno se ve en pantalla y no está activado "reducir movimiento", encima va el clip animado.
//      Cuando ya está cargado, el estático se oculta (nunca se ven dos Xeno superpuestos).
//   4) Si sale de la pantalla, se quita el animado: el navegador deja de decodificar fotogramas.
// Qué clip sale en cada sitio: docs/XENO.md (tabla "Dónde sale Xeno").

import { useEffect, useRef, useState } from 'react'
import { CLIPS } from '@/features/mascot/xenoClips'
import type { XenoClip } from '@/features/mascot/xenoClips'
import { useOnScreen, useReducedMotion } from '@/features/mascot/visibility'

export type MascotPose = XenoClip

type Props = {
  className?: string
  pose?: MascotPose
  /** Solo el fotograma estático (p. ej. mientras otra capa reproduce una reacción encima). */
  still?: boolean
  /** Movimiento suave continuo (flotar y respirar a 60 fps) encima del clip: los clips oficiales tienen pocos
   *  fotogramas (≈9 por segundo) y esto es lo que da la sensación de fluidez. Por defecto, sí. */
  float?: boolean
}

/** Imagen de un clip colocada en la caja común (la usan Mascot y las reacciones de LiveMascot). */
export function ClipImage({ clip, src, hidden = false, onLoad }: { clip: XenoClip; src: string; hidden?: boolean; onLoad?: () => void }) {
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      decoding="async"
      draggable={false}
      onLoad={onLoad}
      style={CLIPS[clip].style}
      className={`select-none ${hidden ? 'invisible' : ''}`}
    />
  )
}

export function Mascot({ className = 'h-32', pose = 'breathe', still = false, float = true }: Props) {
  const box = useRef<HTMLSpanElement>(null)
  const visible = useOnScreen(box)
  const reduce = useReducedMotion()
  const clip = CLIPS[pose]
  const animate = !still && visible && !reduce
  const [ready, setReady] = useState<string | null>(null) // src del animado que ya está cargado
  useEffect(() => {
    if (!animate) setReady(null)
  }, [animate])
  const animatedShown = animate && ready === clip.src

  return (
    <span
      ref={box}
      aria-hidden="true"
      className={`relative inline-block aspect-square select-none align-bottom ${float && visible ? 'xeno-alive' : ''} ${className}`}
    >
      <ClipImage clip={pose} src={clip.still} hidden={animatedShown} />
      {animate && <ClipImage key={clip.src} clip={pose} src={clip.src} hidden={!animatedShown} onLoad={() => setReady(clip.src)} />}
    </span>
  )
}

/** Solo el fotograma estático, sin hooks (para pantallas de error, donde React puede estar a medias). */
export function mascotStill(pose: MascotPose): string {
  return CLIPS[pose].still
}
