import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, TouchEvent } from 'react'
import { createPortal } from 'react-dom'
import { Mascot } from '@/components/Mascot'
import type { MascotPose } from '@/components/Mascot'
import { Wordmark } from '@/components/Wordmark'
import { useProfile } from '@/features/profile/useProfile'
import { LiveMascot } from '@/features/mascot/LiveMascot'
import { preloadClips } from '@/features/mascot/clipLoader'
import { APP_NAME } from '@/lib/constants'
import { burstFrom } from '@/lib/confetti'
import { FINAL_POSE, LAST_SCREEN, TOUR_STEPS, WELCOME_HAPPY, clampScreen, clipsFor, stepAt } from './onboardingRules'
import { TourScene } from './TourScenes'
import type { XenoReact } from './TourScenes'

// Bienvenida a Xenow: pantalla completa por encima de la app, con Xeno como guía.
// 1 bienvenida → 8 escenas con demostraciones → 10 final con gran celebración.
// Se avanza con botones, flechas del teclado o deslizando; se puede volver atrás y saltar en cualquier momento,
// sin esperar a que acaben las animaciones. Con "reducir movimiento" todo aparece sin animaciones.
// Xeno se mueve solo con sus clips oficiales (sin balanceos CSS encima).

export type TourProps = {
  replay: boolean // abierto a mano desde Perfil
  onSkip: () => void
  onDone: () => void
}

const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties

// Posición de las manchas del fondo en cada pantalla (dan sensación de profundidad al avanzar)
const BLOBS: Array<[number, number][]> = [
  [[-10, -8], [60, 10], [10, 70]],
  [[50, -12], [-20, 30], [55, 65]],
  [[-15, 20], [55, -10], [20, 75]],
  [[40, 30], [-10, -15], [60, 70]],
  [[-20, 55], [50, 0], [5, -10]],
  [[55, 50], [-15, 5], [35, -15]],
  [[0, -15], [60, 40], [-15, 60]],
  [[20, 10], [-20, 60], [60, -10]],
  [[-10, 40], [55, -5], [25, 70]],
  [[45, -10], [-15, 50], [60, 60]],
]

function ArrowIcon({ back = false }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-5 w-5 ${back ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

/** Xeno hablando: aparece y le salen las palabras del bocadillo. Si la escena le hace reaccionar, cambia de clip/frase. */
function Guide({ pose, text, side, size = 'h-28 sm:h-32', startDelay = 200 }: {
  pose: MascotPose
  text: string
  side: 'left' | 'right'
  size?: string
  startDelay?: number
}) {
  const words = text.split(' ')
  return (
    <div className={`flex items-end gap-3 ${side === 'right' ? 'flex-row-reverse' : ''}`}>
      <div className="ob-pop shrink-0" style={delay(startDelay - 100)}>
        <Mascot pose={pose} float={false} className={`${size} drop-shadow-[0_10px_14px_rgb(0_0_0/0.12)]`} />
      </div>
      <div
        key={text}
        className={`ob-bubble relative mb-6 min-w-0 flex-1 rounded-3xl border-2 border-line bg-surface px-4 py-3 text-[15px] font-semibold leading-snug shadow-card [@media(max-height:700px)]:text-sm ${
          side === 'right' ? 'rounded-br-md' : 'rounded-bl-md'
        }`}
        style={{ animationDelay: `${startDelay}ms`, transformOrigin: side === 'right' ? '100% 100%' : '0% 100%' }}
      >
        {/* Piquito del bocadillo, apuntando a Xeno */}
        <span
          aria-hidden="true"
          className={`absolute -bottom-[2px] h-4 w-4 rotate-45 border-b-2 border-line bg-surface ${
            side === 'right' ? '-right-[7px] border-r-2' : '-left-[7px] border-l-2'
          }`}
        />
        <p className="relative" aria-live="polite">
          {/* El espacio va FUERA de cada palabra animada (dentro de un inline-block el navegador lo quita) */}
          {words.map((word, i) => (
            <Fragment key={i}>
              <span className="ob-word" style={{ animationDelay: `${startDelay + 120 + i * 35}ms` }}>
                {word}
              </span>
              {i < words.length - 1 ? ' ' : null}
            </Fragment>
          ))}
        </p>
      </div>
    </div>
  )
}

function Background({ screen }: { screen: number }) {
  const spots = BLOBS[screen] ?? BLOBS[0]
  const colors = ['var(--brand)', 'var(--accent)', 'var(--good)']
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {spots.map(([x, y], i) => (
        <div
          key={i}
          className="ob-blob"
          style={{
            width: i === 0 ? '55vmax' : '40vmax',
            height: i === 0 ? '55vmax' : '40vmax',
            transform: `translate(${x}vw, ${y}vh)`,
          }}
        >
          <div className="ob-drift h-full w-full rounded-full" style={{ background: colors[i], animationDelay: `${i * -3}s` }} />
        </div>
      ))}
      <div className="ob-dots absolute inset-0 opacity-70" />
    </div>
  )
}

function Progress({ screen }: { screen: number }) {
  // Un segmento por paso; el actual se estira
  return (
    <div className="flex flex-1 items-center gap-1.5" role="progressbar" aria-label="Progreso del tutorial" aria-valuemin={0} aria-valuemax={TOUR_STEPS.length} aria-valuenow={Math.min(screen, TOUR_STEPS.length)}>
      {TOUR_STEPS.map((step, i) => {
        const index = i + 1
        const state = screen > index ? 'done' : screen === index ? 'now' : 'next'
        return (
          <span
            key={step.id}
            className={`ob-seg h-2 rounded-full ${state === 'next' ? 'bg-line' : 'bg-brand'}`}
            style={{ flexGrow: state === 'now' ? 2.6 : 1 }}
          />
        )
      })}
    </div>
  )
}

function WelcomeScreen({ name, onStart, onSkip }: { name: string | null; onStart: () => void; onSkip: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-8 text-center">
      <div className="relative mb-1 flex h-52 w-52 items-center justify-center sm:h-60 sm:w-60">
        <span aria-hidden="true" className="absolute inset-6 rounded-full bg-brand-soft" />
        <span aria-hidden="true" className="ob-ring absolute inset-6 rounded-full border-4 border-brand" />
        <span aria-hidden="true" className="ob-ring absolute inset-6 rounded-full border-4 border-accent" style={delay(1300)} />
        <svg viewBox="0 0 24 24" aria-hidden="true" className="ob-spark absolute left-4 top-8 h-6 w-6 text-accent" style={delay(200)}>
          <path fill="currentColor" d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" />
        </svg>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="ob-spark absolute bottom-10 right-3 h-5 w-5 text-brand-edge" style={delay(900)}>
          <path fill="currentColor" d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" />
        </svg>
        {/* Xeno aparece saludando y después se emociona por conocerte (dos clips oficiales) */}
        <div className="ob-drop relative">
          <LiveMascot pose={WELCOME_HAPPY} play="welcome" float={false} className="h-40 drop-shadow-[0_14px_18px_rgb(0_0_0/0.15)] sm:h-48" />
        </div>
      </div>

      <h1 id="ob-title" tabIndex={-1} className="ob-up outline-none" style={delay(400)}>
        <Wordmark className="text-5xl sm:text-6xl" slogan sloganClassName="mt-2 text-lg font-bold italic text-brand-ink" />
      </h1>

      <div className="ob-bubble mt-5 max-w-md rounded-3xl border-2 border-line bg-surface px-5 py-4 text-left shadow-card" style={{ animationDelay: '800ms' }}>
        <p className="text-lg font-extrabold leading-snug">¡Holaaa{name ? `, ${name}` : ''}! 👋 Soy Xeno, tu nuevo compañero.</p>
        <p className="mt-1.5 text-[15px] leading-snug text-muted">
          ¡Bienvenido a {APP_NAME}! Estoy aquí para acompañarte mientras construyes nuevos hábitos y consigues tus objetivos.
        </p>
      </div>

      <div className="ob-up mt-7 flex w-full max-w-xs flex-col items-stretch gap-3" style={delay(1000)}>
        <button type="button" onClick={onStart} className="ob-next btn-primary flex items-center justify-center gap-2 px-6 py-4 text-base">
          ¡Encantado, Xeno!
          <span className="ob-arrow"><ArrowIcon /></span>
        </button>
        <button type="button" onClick={onSkip} className="rounded-xl py-2 text-sm font-bold text-muted transition-colors hover:text-ink">
          Saltar introducción
        </button>
      </div>
    </div>
  )
}

function StepScreen({ screen }: { screen: number }) {
  const step = stepAt(screen)!
  // La demostración puede hacer reaccionar a Xeno (otro clip oficial) y cambiar lo que dice
  const [pose, setPose] = useState<MascotPose>(step.pose)
  const [says, setSays] = useState(step.says)
  const react = useCallback<XenoReact>((next, text) => {
    if (next) setPose(next)
    if (text) setSays(text)
  }, [])
  return (
    <div className="mx-auto grid w-full max-w-5xl items-center gap-6 px-5 py-6 [@media(max-height:700px)]:gap-4 [@media(max-height:700px)]:py-3 md:grid-cols-2 md:gap-14 md:px-10">
      <div className={`relative px-1 ${step.side === 'right' ? 'md:order-2' : ''}`}>
        <TourScene id={step.id} react={react} />
      </div>
      <div className="min-w-0">
        <p className="ob-up mb-2 text-xs font-extrabold uppercase tracking-wider text-brand-ink" style={delay(60)}>
          {screen + 1} de {LAST_SCREEN + 1} · {step.tab}
        </p>
        <h2 id="ob-title" tabIndex={-1} className="outline-none ob-up text-3xl font-extrabold leading-tight md:text-4xl" style={delay(120)}>
          {step.title}
        </h2>
        <div className="mt-4">
          <Guide pose={pose} text={says} side={step.side} size="h-28 sm:h-32 [@media(max-height:700px)]:h-20" startDelay={300} />
        </div>
      </div>
    </div>
  )
}

function FinalScreen({ onEnter, replay }: { onEnter: () => void; replay: boolean }) {
  const mascot = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Confeti al llegar (dos golpes, como al completar el día)
    const first = window.setTimeout(() => burstFrom(mascot.current, { count: 70, power: 1.6 }), 450)
    const second = window.setTimeout(() => burstFrom(mascot.current, { count: 40, power: 1.2 }), 1100)
    return () => {
      window.clearTimeout(first)
      window.clearTimeout(second)
    }
  }, [])
  return (
    <div className="flex flex-col items-center justify-center px-6 py-8 text-center">
      <h2 id="ob-title" tabIndex={-1} className="ob-up outline-none" style={delay(200)}>
        <Wordmark className="text-5xl sm:text-6xl" slogan sloganClassName="mt-2 text-lg font-bold italic text-brand-ink" />
      </h2>
      <div className="relative my-3 flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64">
        <span aria-hidden="true" className="glow-rays absolute -inset-10 rounded-full" />
        <span aria-hidden="true" className="glow-pulse absolute inset-10 rounded-full bg-accent-soft blur-xl" />
        {/* La gran celebración de Xeno: coronación con confeti */}
        <div ref={mascot} className="ob-drop relative">
          <LiveMascot pose={FINAL_POSE} play="bigLevel" float={false} className="h-48 drop-shadow-[0_14px_18px_rgb(0_0_0/0.15)] sm:h-56" />
        </div>
      </div>
      <p className="ob-up text-3xl font-extrabold leading-tight" style={delay(450)}>¡Ya estás preparado!</p>
      <p className="ob-up mt-3 max-w-md text-[16px] leading-snug text-muted" style={delay(600)}>
        Recuerda que no tienes que hacerlo todo perfecto. Solo tienes que empezar, avanzar a tu ritmo y no rendirte.
      </p>
      <p className="ob-up mt-2 text-lg font-extrabold text-brand-ink" style={delay(750)}>
        ¡Y yo estaré aquí para acompañarte!
      </p>
      <button
        type="button"
        onClick={onEnter}
        className="ob-up ob-next btn-primary mt-7 flex w-full max-w-xs items-center justify-center gap-2 px-6 py-4 text-base"
        style={delay(900)}
      >
        {replay ? 'Volver a la app' : '¡Empezar mi aventura!'}
        <span className="ob-arrow"><ArrowIcon /></span>
      </button>
    </div>
  )
}

export function OnboardingTour({ replay, onSkip, onDone }: TourProps) {
  const [screen, setScreen] = useState(0)
  const [direction, setDirection] = useState<'next' | 'prev'>('next')
  const [closing, setClosing] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const touchX = useRef<number | null>(null)
  const profile = useProfile()
  const firstName = profile.data?.display_name.trim().split(/\s+/)[0] ?? null

  const go = useCallback(
    (target: number) => {
      const next = clampScreen(target)
      setDirection(next >= screen ? 'next' : 'prev')
      setScreen(next)
    },
    [screen],
  )

  // Cierre con un fundido corto (no de golpe)
  const close = useCallback(
    (then: () => void) => {
      if (closing) return
      setClosing(true)
      window.setTimeout(then, 260)
    },
    [closing],
  )

  // La página de detrás no se mueve mientras está abierto
  useEffect(() => {
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [])

  // Teclado: flechas para moverse, Escape para salir
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'ArrowRight' && screen < LAST_SCREEN) go(screen + 1)
      else if (event.key === 'ArrowLeft' && screen > 0) go(screen - 1)
      else if (event.key === 'Escape') close(onSkip)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [screen, go, close, onSkip])

  // Precarga discreta de los clips de la pantalla siguiente (y de esta): nunca las 72 a la vez
  useEffect(() => {
    preloadClips([...clipsFor(screen), ...clipsFor(screen + 1)])
  }, [screen])

  // Al cambiar de pantalla, el foco va a su título (lo leen los lectores de pantalla; las flechas siguen funcionando)
  useEffect(() => {
    root.current?.querySelector<HTMLElement>('#ob-title')?.focus({ preventScroll: true })
    root.current?.querySelector('[data-scroll]')?.scrollTo({ top: 0 })
  }, [screen])

  function onTouchStart(event: TouchEvent) {
    touchX.current = event.touches[0].clientX
  }
  function onTouchEnd(event: TouchEvent) {
    if (touchX.current === null) return
    const dx = event.changedTouches[0].clientX - touchX.current
    touchX.current = null
    if (Math.abs(dx) < 60) return
    if (dx < 0 && screen > 0 && screen < LAST_SCREEN) go(screen + 1)
    if (dx > 0 && screen > 1) go(screen - 1)
  }

  const isStep = stepAt(screen) !== null
  const isLastStep = screen === TOUR_STEPS.length

  return createPortal(
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ob-title"
      className={`fixed inset-0 z-[70] flex flex-col bg-bg text-ink transition-opacity duration-300 ${closing ? 'opacity-0' : 'animate-fade'}`}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <Background screen={screen} />

      {/* Arriba: progreso y "Saltar" */}
      <div className="pt-safe relative z-10">
        <div className={`mx-auto flex h-14 w-full max-w-5xl items-center gap-4 px-5 md:px-10 ${screen === 0 ? 'invisible' : ''}`}>
          <Progress screen={screen} />
          {isStep && (
            <button type="button" onClick={() => close(onSkip)} className="shrink-0 rounded-full px-3 py-1.5 text-sm font-bold text-muted transition-colors hover:bg-surface-2 hover:text-ink">
              Saltar
            </button>
          )}
        </div>
      </div>

      {/* Contenido de la pantalla (con la animación según la dirección) */}
      <div data-scroll className="relative z-10 flex flex-1 flex-col overflow-y-auto overscroll-contain">
        <div key={screen} className={`my-auto w-full ${screen === 0 ? '' : direction === 'next' ? 'ob-in-next' : 'ob-in-prev'}`}>
          {screen === 0 && <WelcomeScreen name={firstName} onStart={() => go(1)} onSkip={() => close(onSkip)} />}
          {isStep && <StepScreen screen={screen} />}
          {screen === LAST_SCREEN && <FinalScreen replay={replay} onEnter={() => close(onDone)} />}
        </div>
      </div>

      {/* Abajo: atrás / siguiente (solo en los pasos) */}
      {isStep && (
        <div className="pb-safe relative z-10">
          <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-5 pb-4 pt-2 md:px-10 md:pb-8">
            <button
              type="button"
              onClick={() => go(screen - 1)}
              aria-label={screen === 1 ? 'Volver a la bienvenida' : 'Paso anterior'}
              className="ob-back flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-line bg-surface text-ink shadow-card hover:bg-surface-2"
            >
              <ArrowIcon back />
            </button>
            <button
              type="button"
              onClick={() => go(screen + 1)}
              className="ob-next btn-primary flex h-14 flex-1 items-center justify-center gap-2 px-6 text-base sm:max-w-xs"
             
            >
              {stepAt(screen)?.next ?? (isLastStep ? '¡Último paso!' : 'Siguiente')}
              <span className="ob-arrow"><ArrowIcon /></span>
            </button>
          </div>
        </div>
      )}

      {/* Aviso para lectores de pantalla */}
      <p className="sr-only" aria-live="polite">
        {isStep ? `Escena ${screen + 1} de ${LAST_SCREEN + 1}: ${stepAt(screen)!.title}` : ''}
      </p>
    </div>,
    document.body,
  )
}
