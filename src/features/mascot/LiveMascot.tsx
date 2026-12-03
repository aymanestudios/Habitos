import { useEffect, useRef, useState } from 'react'
import { ClipImage, Mascot } from '@/components/Mascot'
import type { MascotPose } from '@/components/Mascot'
import { freshClipUrl, loadClip, preloadClips } from './clipLoader'
import { useMascotReaction } from './mascotBus'
import { durationOf, MASCOT_STATES, pickClip, pickFrom } from './mascotStates'
import type { MascotState } from './mascotStates'
import { CLIPS } from './xenoClips'
import type { XenoClip } from './xenoClips'
import { useOnScreen, useReducedMotion } from './visibility'

type Props = {
  /** Clip de reposo de esta pantalla (en bucle mientras no pasa nada). */
  pose?: MascotPose
  /** Reacción al aparecer (saludo, celebración de una ventana…). Una vez; luego vuelve al reposo. */
  play?: MascotState
  /** Gestos ocasionales de personalidad en reposo (parpadear, mirar…). [] = ninguno. */
  personality?: XenoClip[]
  className?: string
  wrapperClassName?: string
  /** Clips que conviene tener ya cargados en esta pantalla (reacciones probables). */
  preload?: XenoClip[]
  /** A qué reacciones del bus responde este Xeno (por defecto, a todas). Evita que dos Xeno de la misma
   *  pantalla reaccionen a la vez al mismo evento. */
  reacts?: MascotState[]
  /** Flotar y respirar a 60 fps encima de sus clips (por defecto, sí). En el tutorial va sin flotar. */
  float?: boolean
}

type Playing = { state: MascotState; clip: XenoClip; url: string | null; token: number }

// Personalidad: cada cuánto puede hacer un gesto (al azar entre estos dos) y cuánto respeto a quien está usando la app
const GESTURE_MIN_MS = 22_000
const GESTURE_MAX_MS = 45_000
const QUIET_AFTER_INPUT_MS = 8_000

// Última interacción del usuario (tocar, teclear, hacer scroll): mientras trabaja, Xeno no le distrae
let lastInput = 0
if (typeof window !== 'undefined') {
  const mark = () => {
    lastInput = Date.now()
  }
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const) window.addEventListener(type, mark, { passive: true, capture: true })
}

// Xeno vivo. Siempre hay UN Xeno en reposo cargado (su clip en bucle); las reacciones se ponen encima, en la
// misma caja:
//  - cada reacción empieza en su primer fotograma (URL propia sobre el clip ya descargado) y dura EXACTAMENTE
//    lo que dura su archivo × vueltas: nunca cambia de pose antes de tiempo ni desaparece;
//  - no se muestra hasta estar decodificada (nunca hay un hueco en blanco), y al acabar se funde con el reposo;
//  - fuera de pantalla no reacciona ni anima; con "reducir movimiento" solo cambia de dibujo (estático).
export function LiveMascot({ pose = 'breathe', play, personality = [], className = 'h-20', wrapperClassName = '', preload, reacts, float = true }: Props) {
  const anyReaction = useMascotReaction()
  const reaction = anyReaction && (!reacts || reacts.includes(anyReaction.state)) ? anyReaction : null
  const box = useRef<HTMLDivElement>(null)
  const visible = useOnScreen(box)
  const reduce = useReducedMotion()
  const [playing, setPlaying] = useState<Playing | null>(null)
  const [leaving, setLeaving] = useState(false)
  const token = useRef(0)
  const endTimer = useRef<number | undefined>(undefined)
  const liveUrl = useRef<string | null>(null)

  // Qué hay que reproducir: la reacción de entrada (una vez), lo que diga el bus (si Xeno se ve) o un gesto.
  // Una reacción del bus igual o más importante que la de entrada la sustituye.
  const [entry, setEntry] = useState<{ state: MascotState; clip: XenoClip } | undefined>(() => (play ? { state: play, clip: pickClip(play) } : undefined))
  const [gesture, setGesture] = useState<{ clip: XenoClip; n: number } | null>(null)
  const busWins = visible && reaction && (!entry || MASCOT_STATES[reaction.state].priority >= MASCOT_STATES[entry.state].priority)
  const trigger: { state: MascotState; clip: XenoClip; id: string } | null = busWins
    ? { state: reaction.state, clip: reaction.clip, id: `bus:${reaction.id}` }
    : entry
      ? { ...entry, id: 'entry' }
      : gesture
        ? { state: 'personality', clip: gesture.clip, id: `gesture:${gesture.n}` }
        : null
  const triggerId = trigger?.id

  useEffect(() => {
    void loadClip(pose) // el reposo de esta pantalla, siempre
    if (preload) preloadClips(preload)
    return () => {
      window.clearTimeout(endTimer.current)
      if (liveUrl.current) URL.revokeObjectURL(liveUrl.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Personalidad: de vez en cuando (22–45 s), si Xeno se ve, está en reposo y no estás tocando la app, hace un gesto.
  const personalityKey = personality.join(',')
  useEffect(() => {
    if (!visible || reduce || playing || personality.length === 0) return
    let timer: number
    const schedule = () => {
      timer = window.setTimeout(
        () => {
          if (Date.now() - lastInput < QUIET_AFTER_INPUT_MS) schedule() // estás usando la app: luego
          else setGesture((g) => ({ clip: pickFrom(`personality:${personalityKey}`, personality), n: (g?.n ?? 0) + 1 }))
        },
        GESTURE_MIN_MS + Math.random() * (GESTURE_MAX_MS - GESTURE_MIN_MS),
      )
    }
    schedule()
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, reduce, playing, personalityKey])

  // Empieza una reacción. OJO: no se corta cuando el bus "termina" (el bus mide desde el aviso y el clip
  // empieza algo después, al estar decodificado); solo la corta otra reacción nueva o desmontar.
  useEffect(() => {
    if (!trigger) return
    const { state, clip } = trigger
    const ms = durationOf(state, clip)
    if (ms <= 0) return
    if (trigger.id.startsWith('bus:')) setEntry(undefined)
    const mine = ++token.current

    const finish = () => {
      if (mine !== token.current) return
      setLeaving(true) // se funde (220 ms) con el reposo, que ya está debajo
      window.setTimeout(() => {
        if (mine !== token.current) return
        setLeaving(false)
        setPlaying(null)
        setEntry(undefined)
        setGesture(null)
        const used = liveUrl.current
        liveUrl.current = null
        if (used) window.setTimeout(() => URL.revokeObjectURL(used), 1000) // memoria: se libera al acabar
      }, 220)
    }

    const start = (url: string | null) => {
      if (mine !== token.current) {
        if (url) URL.revokeObjectURL(url)
        return
      }
      window.clearTimeout(endTimer.current)
      const previous = liveUrl.current
      liveUrl.current = url
      if (previous) window.setTimeout(() => URL.revokeObjectURL(previous), 1000) // cuando la nueva ya se ve
      setLeaving(false)
      setPlaying({ state, clip, url, token: mine })
      endTimer.current = window.setTimeout(finish, reduce ? Math.min(ms, 1200) : ms)
    }

    if (reduce) start(null) // solo el dibujo estático de esa reacción
    else {
      void freshClipUrl(clip).then(async (url) => {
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
  const covering = !!playing && !leaving

  return (
    <div ref={box} className={wrapperClassName}>
      {/* Flota y respira a 60 fps (reposo y reacciones juntos, así nunca hay saltos al cambiar) */}
      <div className={`relative inline-block aspect-square align-bottom ${visible && float ? 'xeno-alive' : ''} ${className}`}>
        <Mascot pose={pose} float={false} still={covering} className={`h-full ${covering ? 'invisible' : ''}`} />
        {playing && spec && (
          // key: cada reacción es una capa nueva (su "pop" empieza de cero); la de reposo no se toca
          <span
            key={playing.token}
            aria-hidden="true"
            className={`xeno-layer absolute inset-0 origin-bottom ${leaving ? 'opacity-0' : ''} ${reduce ? '' : spec.motion ?? 'xeno-in'}`}
          >
            <ClipImage clip={playing.clip} src={playing.url ?? CLIPS[playing.clip].still} />
          </span>
        )}
      </div>
    </div>
  )
}
