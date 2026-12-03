import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Wordmark } from '@/components/Wordmark'
import { LiveMascot } from '@/features/mascot/LiveMascot'
import { preloadClips } from '@/features/mascot/clipLoader'
import { burstFrom } from '@/lib/confetti'
import { BRAND_SCENES } from './brandIntroRules'

export type BrandIntroProps = { onClose: () => void }

// Presentación de Xenow para quien ya usaba la app: 3 escenas breves, opcional, se puede cerrar en cualquier
// momento (botón, Escape o "Saltar"). No toca ningún dato: solo cuenta la nueva marca y presenta a Xeno.
export function BrandIntro({ onClose }: BrandIntroProps) {
  const [index, setIndex] = useState(0)
  const [closing, setClosing] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const art = useRef<HTMLDivElement>(null)
  const scene = BRAND_SCENES[index]
  const last = index === BRAND_SCENES.length - 1

  const close = useCallback(() => {
    if (closing) return
    setClosing(true)
    window.setTimeout(onClose, 240)
  }, [closing, onClose])

  useEffect(() => {
    preloadClips(BRAND_SCENES.map((s) => s.pose))
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [])

  useEffect(() => {
    root.current?.querySelector<HTMLElement>('#brand-title')?.focus({ preventScroll: true })
    if (last) {
      const timer = window.setTimeout(() => burstFrom(art.current, { count: 50, power: 1.3 }), 500)
      return () => window.clearTimeout(timer)
    }
  }, [index, last])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') close()
      else if (event.key === 'ArrowRight' && !last) setIndex((i) => i + 1)
      else if (event.key === 'ArrowLeft' && index > 0) setIndex((i) => i - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close, last, index])

  return createPortal(
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-labelledby="brand-title"
      className={`fixed inset-0 z-[70] flex flex-col bg-bg text-ink transition-opacity duration-300 ${closing ? 'opacity-0' : 'animate-fade'}`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="ob-blob" style={{ width: '55vmax', height: '55vmax', transform: 'translate(-12vw, -10vh)' }}>
          <div className="ob-drift h-full w-full rounded-full" style={{ background: 'var(--brand)' }} />
        </div>
        <div className="ob-blob" style={{ width: '40vmax', height: '40vmax', transform: 'translate(55vw, 60vh)' }}>
          <div className="ob-drift h-full w-full rounded-full" style={{ background: 'var(--accent)', animationDelay: '-3s' }} />
        </div>
        <div className="ob-dots absolute inset-0 opacity-70" />
      </div>

      {/* Arriba: progreso y cerrar */}
      <div className="pt-safe relative z-10">
        <div className="mx-auto flex h-14 w-full max-w-lg items-center gap-3 px-5">
          <div className="flex flex-1 gap-1.5" role="progressbar" aria-label="Presentación de Xenow" aria-valuemin={1} aria-valuemax={BRAND_SCENES.length} aria-valuenow={index + 1}>
            {BRAND_SCENES.map((s, i) => (
              <span key={s.title} className={`ob-seg h-2 rounded-full ${i <= index ? 'bg-brand' : 'bg-line'}`} style={{ flexGrow: i === index ? 2.6 : 1 }} />
            ))}
          </div>
          <button type="button" onClick={close} className="shrink-0 rounded-full px-3 py-1.5 text-sm font-bold text-muted transition-colors hover:bg-surface-2 hover:text-ink">
            Saltar
          </button>
        </div>
      </div>

      <div className="relative z-10 flex flex-1 flex-col overflow-y-auto">
        <div key={index} className="ob-in-next mx-auto my-auto flex w-full max-w-md flex-col items-center px-6 py-6 text-center">
          {index === 0 && (
            <div className="ob-up mb-2" style={{ animationDelay: '150ms' }}>
              <Wordmark className="text-5xl" slogan sloganClassName="mt-2 text-base font-bold italic text-brand-ink" />
            </div>
          )}
          <div ref={art} className="ob-drop relative my-2 flex h-48 w-48 items-center justify-center">
            <span aria-hidden="true" className="absolute inset-4 rounded-full bg-brand-soft" />
            {last && <span aria-hidden="true" className="glow-rays absolute -inset-6 rounded-full" />}
            <LiveMascot pose={scene.pose} play={scene.play} float={false} className="relative h-44 drop-shadow-[0_12px_16px_rgb(0_0_0/0.14)]" />
          </div>
          <h2 id="brand-title" tabIndex={-1} className="ob-up text-2xl font-extrabold leading-tight outline-none sm:text-3xl" style={{ animationDelay: '250ms' }}>
            {scene.title}
          </h2>
          <p className="ob-up mt-3 text-[16px] leading-snug text-muted" style={{ animationDelay: '380ms' }}>
            {scene.text}
          </p>
        </div>
      </div>

      <div className="pb-safe relative z-10">
        <div className="mx-auto flex w-full max-w-md items-center gap-3 px-5 pb-5 pt-2">
          {index > 0 && (
            <button
              type="button"
              onClick={() => setIndex((i) => i - 1)}
              aria-label="Anterior"
              className="ob-back flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-line bg-surface text-xl font-bold shadow-card hover:bg-surface-2"
            >
              ←
            </button>
          )}
          <button type="button" onClick={() => (last ? close() : setIndex((i) => i + 1))} className="ob-next btn-primary flex h-14 flex-1 items-center justify-center px-6 text-base">
            {last ? '¡Vamos, Xeno!' : 'Siguiente'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
