import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/features/auth/AuthProvider'
import { supabase } from '@/lib/supabase'
import { INTRO_META_KEY, introStorageKey, parseIntroMark } from './brandIntroRules'
import type { IntroMark } from './brandIntroRules'

function readMark(userId: string): IntroMark {
  try {
    return parseIntroMark(localStorage.getItem(introStorageKey(userId)))
  } catch {
    return null
  }
}

function writeMark(userId: string, mark: Exclude<IntroMark, null>) {
  try {
    localStorage.setItem(introStorageKey(userId), mark)
  } catch {
    // sin almacenamiento: la cuenta lo recuerda igual
  }
}

// Solo guarda un dato en los metadatos de la cuenta: no cambia email, contraseña ni sesión.
async function tellAccount(userId: string) {
  const { error } = await supabase.auth.updateUser({ data: { [INTRO_META_KEY]: new Date().toISOString() } })
  if (error) throw error
  writeMark(userId, 'done')
}

/** Estado de la presentación de Xenow para la cuenta con sesión iniciada. */
export function useBrandIntro() {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const seenInAccount = Boolean(user?.user_metadata?.[INTRO_META_KEY])
  const [local, setLocal] = useState<IntroMark>(() => (userId ? readMark(userId) : null))

  useEffect(() => {
    setLocal(userId ? readMark(userId) : null)
  }, [userId])

  // Si la cuenta ya lo sabe (visto en otro dispositivo), se apunta aquí también
  useEffect(() => {
    if (userId && seenInAccount && local !== 'done') {
      writeMark(userId, 'done')
      setLocal('done')
    }
  }, [userId, seenInAccount, local])

  // Visto aquí sin conexión: se reintenta en silencio
  useEffect(() => {
    if (userId && local === 'pending' && !seenInAccount) {
      tellAccount(userId)
        .then(() => setLocal('done'))
        .catch(() => {})
    }
  }, [userId, local, seenInAccount])

  const markSeen = useCallback(() => {
    if (!userId || local) return
    writeMark(userId, 'pending')
    setLocal('pending') // el efecto de arriba lo guarda en la cuenta
  }, [userId, local])

  return { local, seenInAccount, markSeen }
}
