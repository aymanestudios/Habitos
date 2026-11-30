import { CLIPS } from './xenoClips'
import type { XenoClip } from './xenoClips'

// Carga de los clips de Xeno, de uno en uno y solo cuando hacen falta.
// - Cada clip se descarga UNA vez y se guarda en memoria (Blob). Los siguientes usos no tocan la red.
// - Para que una reacción empiece SIEMPRE desde el primer fotograma, cada reproducción usa su propia URL
//   (`blob:`) sobre ese mismo Blob: sin red, sin repetir descargas. Quien la pide la libera al terminar.
// - Nada se carga al abrir la web: el reposo usa el fotograma estático y se precargan solo las reacciones
//   probables de la pantalla (p. ej. en Inicio: salto y lista de tareas) cuando el navegador está libre.

const blobs = new Map<XenoClip, Promise<Blob | null>>()

export function loadClip(clip: XenoClip): Promise<Blob | null> {
  const cached = blobs.get(clip)
  if (cached) return cached
  const request = fetch(CLIPS[clip].src)
    .then((response) => (response.ok ? response.blob() : null))
    .catch(() => null)
    .then((blob) => {
      if (!blob) blobs.delete(clip) // sin conexión: se reintentará la próxima vez
      return blob
    })
  blobs.set(clip, request)
  return request
}

/** URL nueva (empieza en el fotograma 1) para reproducir un clip. null si no se pudo cargar. */
export async function freshClipUrl(clip: XenoClip): Promise<string | null> {
  const blob = await loadClip(clip)
  return blob ? URL.createObjectURL(blob) : null
}

type IdleWindow = Window & { requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number }

/** Precarga discreta (cuando el navegador está libre) de los clips que probablemente toquen pronto. */
export function preloadClips(clips: XenoClip[]) {
  if (typeof window === 'undefined') return
  const run = () => clips.forEach((clip) => void loadClip(clip))
  const idle = (window as IdleWindow).requestIdleCallback
  if (idle) idle(run, { timeout: 4000 })
  else window.setTimeout(run, 1500)
}
