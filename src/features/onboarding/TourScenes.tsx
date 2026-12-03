import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { Icon } from '@/components/Icon'
import type { MascotPose } from '@/components/Mascot'
import { burstFrom } from '@/lib/confetti'
import { BadgeArt } from '@/features/rewards/RewardArt'
import { Flame } from '@/features/streaks/Flame'
import { CLIPS } from '@/features/mascot/xenoClips'
import { DAY_DEMO, HABIT_DEMO_DONE, streakDemoPose } from './onboardingRules'
import type { StepId } from './onboardingRules'

// Demostraciones del tutorial. TODO es de ejemplo (lo pone en cada tarjeta): no se crean hábitos, no se da
// XP, no se tocan niveles ni Supabase. Algunas escenas hacen reaccionar a Xeno (cambia su clip o su frase).

export type XenoReact = (pose: MascotPose | null, says?: string) => void

const d = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties

function Frame({ children, label = 'Ejemplo' }: { children: ReactNode; label?: string }) {
  return (
    <div className="relative w-full rounded-[1.75rem] border-2 border-line bg-surface/85 p-4 shadow-card backdrop-blur-sm sm:p-5 [@media(max-height:700px)]:p-3">
      <span className="absolute -top-2.5 left-5 rounded-full border border-line bg-surface px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-muted">
        {label}
      </span>
      {children}
    </div>
  )
}

function Sparkle({ className, delay = 0 }: { className: string; delay?: number }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`ob-spark absolute h-5 w-5 text-accent ${className}`} style={d(delay)}>
      <path fill="currentColor" d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" />
    </svg>
  )
}

/** Tras `ms`, ejecuta `fn` (se cancela al cambiar de escena). */
function useLater(fn: () => void, ms: number, when = true) {
  const latest = useRef(fn)
  latest.current = fn
  useEffect(() => {
    if (!when) return
    const timer = window.setTimeout(() => latest.current(), ms)
    return () => window.clearTimeout(timer)
  }, [ms, when])
}

// ---------- 2. ¿Qué es Xenow? ----------
function AboutScene() {
  const items = [
    { icon: 'check' as const, label: 'Hábitos', tone: 'bg-good-soft text-good-ink' },
    { icon: 'bolt' as const, label: 'XP', tone: 'bg-accent-soft text-accent-ink' },
    { icon: 'flame' as const, label: 'Rachas', tone: 'bg-danger-soft text-danger' },
    { icon: 'trophy' as const, label: 'Logros', tone: 'bg-brand-soft text-brand-ink' },
    { icon: 'friends' as const, label: 'Amigos', tone: 'bg-surface-2 text-ink' },
  ]
  return (
    <Frame label="Lo que encontrarás">
      <div className="relative grid grid-cols-3 gap-2.5 sm:grid-cols-5">
        {items.map((item, i) => (
          <div key={item.label} className="ob-pop flex flex-col items-center gap-1.5 rounded-2xl bg-surface-2 p-3" style={d(150 + i * 120)}>
            <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${item.tone}`}>
              <Icon name={item.icon} className="h-6 w-6" />
            </span>
            <span className="text-xs font-extrabold">{item.label}</span>
          </div>
        ))}
        <Sparkle className="-top-2 right-6" delay={500} />
        <Sparkle className="-bottom-2 left-8 h-3.5 w-3.5" delay={1200} />
      </div>
    </Frame>
  )
}

// ---------- 3. Hábitos: marca la casilla ----------
function HabitsScene({ react }: { react: XenoReact }) {
  const [done, setDone] = useState(false)
  const box = useRef<HTMLButtonElement>(null)

  function mark() {
    if (done) return
    setDone(true)
    burstFrom(box.current, { count: 26, power: 0.8 })
    react('jumpJoy', HABIT_DEMO_DONE) // Xeno salta de alegría…
  }
  // …y vuelve a su lista cuando acaba el salto (duración real del clip)
  useLater(() => react('checklistPencil', HABIT_DEMO_DONE), CLIPS.jumpJoy.ms, done)

  return (
    <Frame label="Ejemplo · pruébalo">
      <div className={`flex items-center gap-3 rounded-2xl p-3 transition-colors duration-300 ${done ? 'bg-good-soft' : 'bg-surface-2'}`}>
        <button
          ref={box}
          type="button"
          role="checkbox"
          aria-checked={done}
          aria-label="Marcar el hábito de ejemplo: Beber agua"
          onClick={mark}
          className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 transition-all active:scale-90 ${
            done ? 'border-good bg-good text-white' : 'ob-glow-badge border-brand bg-surface text-transparent'
          }`}
        >
          <Icon name="check" className={`h-6 w-6 ${done ? 'animate-pop-in' : ''}`} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className={`truncate font-bold ${done ? 'text-good-ink' : ''}`}>Beber agua</span>
            <span className="shrink-0 text-xs font-semibold text-muted">{done ? '8 / 8 vasos' : '7 / 8 vasos'}</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line/70">
            <div className={`h-full rounded-full transition-all duration-700 ${done ? 'bg-good' : 'bg-brand'}`} style={{ width: done ? '100%' : '87%' }} />
          </div>
        </div>
      </div>
      <div className="mt-3 flex min-h-8 items-center justify-center">
        {done ? (
          <span className="animate-pop-in inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-sm font-extrabold text-[#3d2a00]">
            <Icon name="bolt" className="h-4 w-4" /> +15 XP (de ejemplo)
          </span>
        ) : (
          <span className="text-sm font-bold text-brand-ink">👆 Toca la casilla</span>
        )}
      </div>
    </Frame>
  )
}

// ---------- 4. XP y niveles: la barra se llena y sube de nivel ----------
function XpScene({ react }: { react: XenoReact }) {
  const [level, setLevel] = useState(3)
  const [full, setFull] = useState(false)
  const badge = useRef<HTMLSpanElement>(null)
  useLater(() => setFull(true), 500)
  useLater(() => {
    setLevel(4)
    burstFrom(badge.current, { count: 40, power: 1 })
    react('levelUp', '¡Nivel 4! Así se siente subir de nivel. 🎉')
  }, 2000)
  useLater(() => react('coin'), 2000 + CLIPS.levelUp.ms)
  return (
    <Frame>
      <div className="flex items-center gap-3">
        <span
          ref={badge}
          key={level}
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl font-extrabold ${level === 4 ? 'animate-pop-in bg-accent text-[#3d2a00]' : 'bg-accent-soft text-accent-ink'}`}
        >
          {level}
        </span>
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex justify-between text-xs font-semibold text-muted">
            <span>Nivel {level}</span>
            <span>{level === 4 ? '¡Subiste!' : 'Nivel 4'}</span>
          </div>
          <div className="relative h-3.5 overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-[1400ms] ease-out"
              style={{ width: level === 4 ? '8%' : full ? '100%' : '55%' }}
            />
          </div>
        </div>
      </div>
      <div className="relative mt-6 grid grid-cols-3 gap-2">
        {[{ label: 'Fácil', xp: 10 }, { label: 'Media', xp: 20 }, { label: 'Difícil', xp: 30 }].map((item, i) => (
          <div key={item.label} className="ob-up relative rounded-2xl bg-surface-2 px-2 py-3 text-center" style={d(300 + i * 120)}>
            <span className="block text-xs font-semibold text-muted">{item.label}</span>
            <span className="block text-lg font-extrabold text-accent-ink">+{item.xp} XP</span>
          </div>
        ))}
      </div>
    </Frame>
  )
}

// ---------- 5. Rachas: la llama real crece y Xeno se emociona ----------
const STREAK_DAYS = [1, 3, 7, 30]
function StreaksScene({ react }: { react: XenoReact }) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (step >= STREAK_DAYS.length - 1) return
    const timer = window.setTimeout(() => setStep((s) => s + 1), 1700)
    return () => window.clearTimeout(timer)
  }, [step])
  const days = STREAK_DAYS[step]
  useEffect(() => {
    if (step > 0) react(streakDemoPose(days))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step])
  return (
    <Frame>
      <div className="flex items-center gap-4">
        <div key={days} className="shrink-0">
          <Flame days={days} size={96} moment={step > 0 ? 'evolve' : 'ignite'} />
        </div>
        <div className="min-w-0 flex-1">
          <p key={`n${days}`} className="animate-pop-in text-3xl font-extrabold leading-none">
            {days} {days === 1 ? 'día' : 'días'}
          </p>
          <p className="mt-1 text-sm font-semibold text-muted">de racha</p>
          <div className="mt-3 flex gap-1.5">
            {STREAK_DAYS.map((value, i) => (
              <span key={value} className={`h-2 flex-1 rounded-full transition-colors duration-500 ${i <= step ? 'bg-good' : 'bg-line'}`} />
            ))}
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-xs font-semibold text-muted">Cada día con el 70 % de tus hábitos hecho, suma</p>
    </Frame>
  )
}

// ---------- 6. Amigos: dos perfiles conectados (sin datos reales) ----------
function Person({ label, tone }: { label: string; tone: string }) {
  return (
    <span className={`flex h-14 w-14 items-center justify-center rounded-full border-4 border-surface text-lg font-extrabold shadow-card ${tone}`}>
      {label}
    </span>
  )
}
function FriendsScene({ react }: { react: XenoReact }) {
  useLater(() => react('highFive', '¡Así de fácil! Os animáis y sumáis juntos.'), 1600)
  return (
    <Frame>
      <div className="relative flex items-center justify-between px-2">
        <div className="ob-pop flex flex-col items-center gap-1" style={d(150)}>
          <Person label="Tú" tone="bg-brand text-on-brand" />
          <span className="text-xs font-bold text-muted">Nivel 4</span>
        </div>
        <svg viewBox="0 0 120 20" className="mx-1 h-5 flex-1" aria-hidden="true">
          <line x1="2" y1="10" x2="118" y2="10" stroke="var(--brand-edge)" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 10" className="ob-dash" />
        </svg>
        <span className="ob-pop absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-accent text-[#3d2a00] shadow-card" style={d(450)}>
          <Icon name="friends" className="h-5 w-5" />
        </span>
        <div className="ob-pop flex flex-col items-center gap-1" style={d(300)}>
          <Person label="A" tone="bg-accent-soft text-accent-ink" />
          <span className="text-xs font-bold text-muted">Amigo/a</span>
        </div>
      </div>
      <p className="ob-up mt-4 flex items-center justify-center gap-2 text-xs font-bold text-muted" style={d(700)}>
        Os añadís con un código
        <span className="rounded-lg border-2 border-dashed border-brand-edge px-2 py-0.5 font-mono tracking-[0.2em] text-brand-ink">••••••</span>
      </p>
    </Frame>
  )
}

// ---------- 7. Retos en equipo: 8 + 12 = 20 km ----------
function TeamScene({ react }: { react: XenoReact }) {
  const [go, setGo] = useState(false)
  const bar = useRef<HTMLDivElement>(null)
  useLater(() => setGo(true), 500)
  useLater(() => {
    burstFrom(bar.current, { count: 36, power: 1 })
    react('highFive', '¡20 de 20! Reto superado entre los dos. 🙌')
  }, 2300)
  return (
    <Frame>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-extrabold">Reto en equipo · 20 km</span>
        <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-extrabold tabular-nums">{go ? 20 : 0}/20 km</span>
      </div>
      <div ref={bar} className="flex h-4 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
        <span className="h-full bg-brand transition-[width] duration-[1600ms] ease-out" style={{ width: go ? '40%' : '0%' }} />
        <span className="h-full bg-accent transition-[width] delay-500 duration-[1300ms] ease-out" style={{ width: go ? '60%' : '0%' }} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-2xl bg-surface-2 py-2">
          <p className="text-xs font-bold text-muted">Tú</p>
          <p className="text-lg font-extrabold text-brand-ink">8 km</p>
        </div>
        <div className="rounded-2xl bg-surface-2 py-2">
          <p className="text-xs font-bold text-muted">Tu compañero/a</p>
          <p className="text-lg font-extrabold text-accent-ink">12 km</p>
        </div>
      </div>
    </Frame>
  )
}

// ---------- 8. Logros: se desbloquea una insignia de ejemplo ----------
function RewardsScene({ react }: { react: XenoReact }) {
  const [open, setOpen] = useState(false)
  const art = useRef<HTMLDivElement>(null)
  useLater(() => {
    setOpen(true)
    burstFrom(art.current, { count: 34, power: 1 })
    react('trophyGet', '¡Insignia desbloqueada! (Esta es de ejemplo.)')
  }, 1400)
  return (
    <Frame>
      <div className="flex items-center gap-4">
        <div ref={art} className={`shrink-0 transition-transform duration-500 ${open ? 'ob-glow-badge scale-110' : ''}`}>
          <BadgeArt metric="best_streak" rarity="special" locked={!open} size={72} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold uppercase tracking-wide text-muted">{open ? '¡Nuevo logro!' : 'Bloqueado'}</p>
          <p className="text-lg font-extrabold">Constancia</p>
          <p className="text-sm text-muted">Mantén una racha de 7 días</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-4 place-items-center gap-2 opacity-80">
        {(['habits_done', 'level', 'friends', 'study_done'] as const).map((metric, i) => (
          <div key={metric} className="ob-pop" style={d(200 + i * 120)}>
            <BadgeArt metric={metric} rarity={i === 1 ? 'legendary' : 'common'} locked size={44} />
          </div>
        ))}
      </div>
    </Frame>
  )
}

// ---------- 9. Tu día: un resumen de ejemplo, tarjeta a tarjeta ----------
function DayScene({ react }: { react: XenoReact }) {
  const [card, setCard] = useState(0)
  useEffect(() => {
    react(DAY_DEMO[card].pose)
    if (card >= DAY_DEMO.length - 1) return
    const timer = window.setTimeout(() => setCard((c) => c + 1), 1600)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card])
  return (
    <Frame label="Ejemplo · así será tu resumen">
      <div className="grid grid-cols-2 gap-2">
        {DAY_DEMO.map((item, i) => (
          <div
            key={item.label}
            className={`rounded-2xl p-3 transition-all duration-500 ${i <= card ? 'bg-brand-soft opacity-100' : 'bg-surface-2 opacity-40'} ${i === card ? 'scale-[1.04]' : ''}`}
          >
            <p className="text-[11px] font-bold uppercase tracking-wide text-muted">{item.label}</p>
            <p className="text-base font-extrabold">{item.value}</p>
          </div>
        ))}
      </div>
    </Frame>
  )
}

export function TourScene({ id, react }: { id: StepId; react: XenoReact }) {
  switch (id) {
    case 'about':
      return <AboutScene />
    case 'habits':
      return <HabitsScene react={react} />
    case 'xp':
      return <XpScene react={react} />
    case 'streaks':
      return <StreaksScene react={react} />
    case 'friends':
      return <FriendsScene react={react} />
    case 'team':
      return <TeamScene react={react} />
    case 'rewards':
      return <RewardsScene react={react} />
    case 'day':
      return <DayScene react={react} />
  }
}
