import type { ReactNode } from 'react'
import { LiveMascot } from '@/features/mascot/LiveMascot'
import type { MascotState } from '@/features/mascot/mascotStates'
import type { XenoClip } from '@/features/mascot/xenoClips'

/** Xeno compacto junto al título (cada página elige su pose y sus gestos). */
export type HeaderMascot = { pose: XenoClip; personality?: XenoClip[]; reacts?: MascotState[]; preload?: XenoClip[] }

type Props = { title: string; subtitle?: string; action?: ReactNode; mascot?: HeaderMascot | null }

export function PageHeader({ title, subtitle, action, mascot }: Props) {
  return (
    <header className="flex items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        {/* Xeno va en la línea del subtítulo: el título conserva todo el ancho y en móvil no pisa nada */}
        {(subtitle || mascot) && (
          <div className="mt-1 flex items-end justify-between gap-2">
            {subtitle && <p className="min-w-0 text-muted">{subtitle}</p>}
            {mascot && (
              <LiveMascot
                pose={mascot.pose}
                personality={mascot.personality}
                reacts={mascot.reacts}
                preload={mascot.preload}
                className="-mt-3 h-14"
                wrapperClassName="shrink-0"
              />
            )}
          </div>
        )}
      </div>
      {action}
    </header>
  )
}
