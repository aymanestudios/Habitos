// Presentación de la nueva marca (Progress&Go → Xenow) para quien YA usaba la app. TypeScript puro.
//
// Se enseña UNA vez por cuenta y no toca el estado del tutorial. Dónde se recuerda:
//  - en la cuenta (Supabase Auth, user_metadata.xenow_intro_seen_at): vale en todos los dispositivos, sin
//    tablas ni migraciones nuevas;
//  - en el dispositivo (localStorage), para no esperar a la red y por si no hay conexión:
//      'done'    → la cuenta ya lo sabe
//      'pending' → visto aquí, falta guardarlo en la cuenta (se reintenta)
// Quien se registra ahora ve el tutorial nuevo (que ya presenta Xenow) y al terminarlo se marca también esto.

export type IntroMark = 'done' | 'pending' | null

export const INTRO_META_KEY = 'xenow_intro_seen_at'

export function introStorageKey(userId: string): string {
  return `pg-xenow-intro:${userId}`
}

export function parseIntroMark(value: string | null): IntroMark {
  return value === 'done' || value === 'pending' ? value : null
}

/** ¿Hay que enseñar ahora la presentación de Xenow? */
export function shouldShowBrandIntro(input: {
  tourOpen: boolean // el tutorial está abierto (nunca a la vez)
  onboarded: boolean | undefined // ya hizo (o saltó) el tutorial; undefined = aún no se sabe
  local: IntroMark
  seenInAccount: boolean
}): boolean {
  if (input.tourOpen) return false
  if (input.onboarded !== true) return false // usuarios nuevos o aún cargando: no
  if (input.local) return false
  return !input.seenInAccount
}

export type BrandScene = { title: string; text: string; pose: 'wave' | 'cheer' | 'flameDance'; play?: 'welcome' | 'excited' | 'celebrate' }

// Tres escenas breves
export const BRAND_SCENES: BrandScene[] = [
  {
    title: '¡Hola otra vez! Tenemos novedades.',
    text: 'Progress&Go ahora se llama Xenow. Seguimos siendo la misma aventura, ¡pero con una nueva identidad!',
    pose: 'wave',
  },
  {
    title: '¡Yo soy Xeno!',
    text: 'Ahora puedo acompañarte por toda la aplicación, celebrar tus logros y animarte mientras completas tus objetivos.',
    pose: 'cheer',
    play: 'excited',
  },
  {
    title: 'Todo lo que has conseguido sigue aquí.',
    text: 'Tus hábitos, niveles, rachas y logros siguen formando parte de tu progreso. ¡Vamos a por más!',
    pose: 'flameDance',
    play: 'celebrate',
  },
]
