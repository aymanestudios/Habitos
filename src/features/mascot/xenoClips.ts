// Las animaciones oficiales de Xeno (public/xeno). TypeScript puro.
//
// Los datos (duración real, fotogramas, colocación) los GENERA scripts/xeno-build.py en xenoClipData.ts.
// Cada clip es un WebP animado SIN PÉRDIDA (mismos píxeles, colores, tiempos y transparencia que el GIF
// oficial) + su primer fotograma (`still`). Los archivos no se reescalan: cada uno trae cuánto ocupa y dónde
// va dentro de una caja cuadrada común, para que Xeno mida siempre lo mismo y apoye los pies en el mismo sitio.

import type { CSSProperties } from 'react'
import { CLIP_DATA } from './xenoClipData'

export type XenoClip = keyof typeof CLIP_DATA

export type ClipInfo = { src: string; still: string; ms: number; frames: number; label: string; file: string; style: CSSProperties }

export const CLIPS = Object.fromEntries(
  (Object.keys(CLIP_DATA) as XenoClip[]).map((id) => {
    const d = CLIP_DATA[id]
    const info: ClipInfo = {
      src: `/xeno/${id}.webp`,
      still: `/xeno/${id}-still.webp`,
      ms: d.ms,
      frames: d.frames,
      label: d.label,
      file: d.file,
      style: { position: 'absolute', left: `${d.x}%`, top: `${d.y}%`, width: `${d.pw}%`, height: `${d.ph}%`, maxWidth: 'none' },
    }
    return [id, info]
  }),
) as Record<XenoClip, ClipInfo>

export const ALL_CLIPS = Object.keys(CLIP_DATA) as XenoClip[]
