import { useEffect, useRef, useState } from 'react'
import { Mascot } from '@/components/Mascot'
import type { MascotPose } from '@/components/Mascot'
import { useMascotReaction } from './mascotBus'
import { MASCOT_STATES } from './mascotStates'
import type { MascotState } from './mascotStates'

type Props = {
  /** Pose y movimiento de reposo (lo que hace cuando no pasa nada). */
  pose?: MascotPose
  idleClass?: string
  /** Fuerza un estado (p. ej. dentro de una celebración). Si se omite, escucha al bus. */
  state?: MascotState
  className?: string
  wrapperClassName?: string
  /** Reacción corta al aparecer (saludo, ánimo…). Solo para esta mascota, no avisa a las demás. */
  greet?: MascotState
}

// Mascota que reacciona. Lleva la pose y el movimiento (transform) en una caja propia, así sirve igual con
// la imagen de siempre que con una skin animada. Si la caja sale de pantalla se pausan los bucles infinitos,
// y con "reducir movimiento" el sistema ya apaga los movimientos: queda el cambio de pose como alternativa.
export function LiveMascot({ pose = 'default', idleClass = 'animate-breathe', state, className = 'h-20', wrapperClassName = '', greet }: Props) {
  const reaction = useMascotReaction()
  const box = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const element = box.current
    if (!element || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // Saludo al aparecer: dura lo que dice su estado y vuelve al reposo
  // (se lee solo al montar: si `greet` cambia después, no se repite)
  const [greeting, setGreeting] = useState<MascotState | null>(greet ?? null)
  useEffect(() => {
    if (!greeting) return
    const timer = window.setTimeout(() => setGreeting(null), MASCOT_STATES[greeting].ms || 800)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const active = state ?? reaction?.state ?? greeting ?? undefined
  const spec = active ? MASCOT_STATES[active] : null
  return (
    <div
      ref={box}
      key={state ? state : reaction ? reaction.id : greeting ?? 'rest'}
      className={`origin-bottom ${spec ? spec.anim : idleClass} ${visible ? '' : 'mascot-paused'} ${wrapperClassName}`}
    >
      <Mascot pose={spec ? spec.pose : pose} className={`origin-bottom ${className}`} />
    </div>
  )
}
