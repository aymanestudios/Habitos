import { useEffect, useRef, useState } from 'react'
import { Mascot } from '@/components/Mascot'
import type { MascotPose } from '@/components/Mascot'
import { freshClipUrl, preloadClips } from './clipLoader'
import { useMascotReaction } from './mascotBus'
import { durationOf, MASCOT_STATES } from './mascotStates'
import type { MascotState } from './mascotStates'
import { CLIPS } from './xenoClips'
import type { XenoClip } from './xenoClips'
import { useOnScreen, useReducedMotion } from './visibility'

type Props = {
  /** Clip de reposo (lo que hace cuando no pasa nada). */
  pose?: MascotPose
  /** Reacción al aparecer (saludo, ánimo, celebración de una ventana…). Se reproduce una vez y vuelve al reposo. */
  play?: MascotState
  className?: string
  wrapperClassName?: string
  /** Clips que conviene tener ya cargados en esta pantalla (reacciones probables). */
  preload?: XenoClip[]
}

type Playing = { state: MascotState; url: string | null; token: number }

// Xeno vivo. Siempre hay UN Xeno en reposo cargado; las reacciones se ponen encima, en la misma caja:
//  - cada reacción empieza en su primer fotograma (URL propia sobre el clip ya descargado);
//  - no se muestra hasta estar decodificada (nunca hay un hueco en blanco);
//  - dura lo que el clip × sus vueltas y luego desaparece: debajo sigue el reposo, con un pequeño "asentarse";
//  - fuera de pantalla no reacciona ni anima; con "reducir movimiento" solo cambia de dibujo (estático).
export function LiveMascot({ pose = 'idle', play, className = 'h-20', wrapperClassName = '', preload }: Props) {
  const reaction = useMascotReaction()
  const box = useRef<HTMLDivElement>(null)
  const visible = useOnScreen(box)
  const reduce = useReducedMotion()
  const [playing, setPlaying] = useState<Playing | null>(null)
  const [settling, setSettling] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const token = useRef(0)
  const endTimer = useRef<number | undefined>(undefined)
  const liveUrl = useRef<string | null>(null)

  // Qué hay que reproducir: la reacción de entrada (una vez) o lo que diga el bus (si Xeno se ve).
  // Una reacción del bus igual o más importante que la de entrada la sustituye.
  const [entry, setEntry] = useState<MascotState | undefined>(play)
  const busWins = visible && reaction && (!entry || MASCOT_STATES[reaction.state].priority >= MASCOT_STATES[entry].priority)
  const trigger: { state: MascotState; id: string } | null = busWins
    ? { state: reaction.state, id: `bus:${reaction.id}` }
    : entry
      ? { state: entry, id: 'entry' }
      : null
  const triggerId = trigger?.id

  useEffect(() => {
    if (preload) preloadClips(preload)
    return () => {
      window.clearTimeout(endTimer.current)
      if (liveUrl.current) URL.revokeObjectURL(liveUrl.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Empieza una reacción. OJO: no se cancela cuando el bus "termina" (el bus mide desde el aviso y el clip
  // empieza algo después, al estar decodificado); solo la corta otra reacción nueva o desmontar.
  useEffect(() => {
    if (!trigger) return
    const state = trigger.state
    const ms = durationOf(state)
    if (ms <= 0) return
    if (trigger.id.startsWith('bus:')) setEntry(undefined)
    const mine = ++token.current

    const start = (url: string | null) => {
      if (mine !== token.current) {
        if (url) URL.revokeObjectURL(url)
        return
      }
      window.clearTimeout(endTimer.current)
      const previous = liveUrl.current
      liveUrl.current = url
      if (previous) window.setTimeout(() => URL.revokeObjectURL(previous), 1000) // cuando la nueva ya se ve
      setSettling(false)
      setLeaving(false)
      setPlaying({ state, url, token: mine })
      endTimer.current = window.setTimeout(() => {
        if (mine !== token.current) return
        // Salida suave: la reacción se funde (180 ms) mientras debajo ya está el reposo
        setLeaving(true)
        window.setTimeout(() => {
          if (mine !== token.current) return
          setLeaving(false)
          setPlaying(null)
          setEntry(undefined)
          const used = liveUrl.current
          liveUrl.current = null
          if (used) window.setTimeout(() => URL.revokeObjectURL(used), 1000) // memoria: se libera al acabar
          setSettling(true)
          window.setTimeout(() => setSettling(false), 320)
        }, 180)
      }, reduce ? Math.min(ms, 1200) : ms)
    }

    if (reduce) start(null) // solo el dibujo estático de esa reacción
    else {
      void freshClipUrl(MASCOT_STATES[state].clip).then(async (url) => {
        if (url) {
          const image = new Image()
          image.src = url
          await image.decode().catch(() => {})
        }
        start(url) // sin conexión (url null): al menos cambia de dibujo
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerId, reduce])

  const spec = playing ? MASCOT_STATES[playing.state] : null

  return (
    <div ref={box} className={`${visible ? '' : 'mascot-paused'} ${wrapperClassName}`}>
      <div className={`relative inline-block origin-bottom align-bottom ${visible ? 'xeno-alive' : ''}`}>
       <div className={`relative origin-bottom ${settling && !reduce ? 'mascot-settle' : ''}`}>
        <Mascot pose={pose} float={false} still={!!playing && !leaving} className={`${className} ${playing && !leaving ? 'invisible' : ''}`} />
        {playing && spec && (
          // key: cada reacción es una capa nueva (su movimiento empieza de cero); la de reposo no se toca
          <div
            key={playing.token}
            className={`xeno-layer absolute inset-0 origin-bottom ${leaving ? 'opacity-0' : ''} ${spec.motion && !reduce ? spec.motion : ''}`}
          >
            <img
              src={playing.url ?? CLIPS[spec.clip].still}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="h-full w-full select-none"
            />
          </div>
        )}
       </div>
      </div>
    </div>
  )
}
