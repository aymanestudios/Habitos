import { lazy, Suspense } from 'react'
import type { ComponentType } from 'react'
import { useNavigate } from 'react-router'
import { useHabits } from '@/features/habits/useHabits'
import type { BrandIntroProps } from './BrandIntro'
import type { TourProps } from './OnboardingTour'
import { shouldShowBrandIntro } from './brandIntroRules'
import { useBrandIntro } from './useBrandIntro'
import { useOnboarding } from './useOnboarding'

// El tutorial y la presentación de Xenow se descargan aparte (solo los necesita quien los va a ver).
// Si la descarga fallase, no se enseñan: nunca deben impedir usar la app.
const OnboardingTour = lazy<ComponentType<TourProps>>(() =>
  import('./OnboardingTour')
    .then((module) => ({ default: module.OnboardingTour }))
    .catch(() => ({ default: () => null })),
)
const BrandIntro = lazy<ComponentType<BrandIntroProps>>(() =>
  import('./BrandIntro')
    .then((module) => ({ default: module.BrandIntro }))
    .catch(() => ({ default: () => null })),
)

// Va dentro de RequireAuth: solo existe con la sesión iniciada y no retrasa la carga de la app
// (mientras se comprueba si ya los viste, no sale nada).
//  - Cuenta nueva: tutorial de bienvenida a Xenow (10 escenas).
//  - Cuenta que ya usaba la app (Progress&Go): presentación breve de Xenow, una sola vez.
export function OnboardingGate() {
  const { open, replay, finish, onboarded } = useOnboarding()
  const intro = useBrandIntro()
  const habits = useHabits()
  const navigate = useNavigate()

  if (open) {
    const close = (enterApp: boolean) => {
      finish()
      intro.markSeen() // el tutorial nuevo ya presenta Xenow: no hace falta la presentación aparte
      if (!enterApp || replay) return
      // Al terminar por primera vez: sin hábitos, directo a crear el primero; con hábitos, a Inicio
      const hasHabits = (habits.data?.length ?? 0) > 0
      navigate(hasHabits ? '/' : '/habitos/nuevo')
    }
    return (
      <Suspense fallback={null}>
        <OnboardingTour replay={replay} onSkip={() => close(false)} onDone={() => close(true)} />
      </Suspense>
    )
  }

  if (shouldShowBrandIntro({ tourOpen: open, onboarded, local: intro.local, seenInAccount: intro.seenInAccount })) {
    return (
      <Suspense fallback={null}>
        <BrandIntro onClose={intro.markSeen} />
      </Suspense>
    )
  }
  return null
}
