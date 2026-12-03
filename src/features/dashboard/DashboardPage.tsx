import { useEffect, useMemo, useRef, useState } from 'react'
import { LoadError } from '@/components/LoadError'
import { Link, useLocation } from 'react-router'
import { Card } from '@/components/Card'
import { HabitRow } from '@/components/HabitRow'
import { Icon } from '@/components/Icon'
import { LevelBar } from '@/components/LevelBar'
import { Mascot } from '@/components/Mascot'
import { LiveMascot } from '@/features/mascot/LiveMascot'
import { dayAlreadyCelebrated } from '@/features/celebrations/celebrationRules'
import { greetOnce } from '@/features/mascot/mascotBus'
import { homePersonality, homePose, mascotMood, reactionFor } from './mascotRules'
import type { XenoClip } from '@/features/mascot/xenoClips'
import { easyStart, takeRecap, welcomeFor } from './homeRules'
import { HomeChallenges } from '@/features/challenges/HomeChallenges'
import { HomeTeam } from '@/features/team/HomeTeam'
import type { Welcome } from './homeRules'
import { useTodayGlance, useWeekRecap } from './useHome'
import { WeekRecapSheet } from './WeekRecapSheet'
import { DayRecapInvite } from '@/features/dayRecap/DayRecapInvite'
import { useDayRecap } from '@/features/dayRecap/useDayRecap'
import { Avatar } from '@/components/Avatar'
import { activityText, timeAgo } from '@/features/friends/friendRules'
import { useFriendActivity } from '@/features/friends/useFriends'
import { nextRewards, remainingText } from '@/features/rewards/rewardRules'
import { completesHabit } from '@/features/posts/postRules'
import { SharePostSheet } from '@/features/posts/SharePostSheet'
import { useMyRecentPosts } from '@/features/posts/usePosts'
import { HomeStreaks } from '@/features/streaks/HomeStreaks'
import { KindPreview } from '@/features/rewards/RewardArt'
import { useMyRewards } from '@/features/rewards/useRewards'
import { PageSkeleton } from '@/components/Skeleton'
import { ProgressRing } from '@/components/ProgressRing'
// Hoy es la pantalla que junta cosas de otras partes, por eso (y solo por eso) importa de habits y profile.
import { buildDayItems, dayMessage, isDailyKind, itemMeta, summarizeDay } from '@/features/habits/dayRules'
import type { DayItem } from '@/features/habits/dayRules'
import { errorMessage, friendlyProgressError } from '@/features/habits/habitRules'
import { useAddProgress, useHabitLogs } from '@/features/habits/useHabitLogs'
import { useHabits } from '@/features/habits/useHabits'
import { streakLabel } from '@/features/profile/progressRules'
import { completeChanges, groupReminders, timeLabel } from '@/features/reminders/reminderRules'
import { useReminders, useUpdateReminder } from '@/features/reminders/useReminders'
import { useProfile } from '@/features/profile/useProfile'
import { useProgress } from '@/features/profile/useProgress'
import { useCelebrations } from '@/features/celebrations/CelebrationProvider'
import { addDays, getUserTimezone, greetingFor, localHour, weekStart } from '@/lib/dates'
import { useNow } from '@/lib/useNow'
import { useToday } from '@/lib/useToday'

// Reacciones probables en Inicio: se precargan cuando el navegador está libre (el resto, al usarse)
const PRELOAD_HOME: XenoClip[] = ['habitDone', 'jumpJoy', 'checklistCrown']

type View = 'today' | 'yesterday'

export function DashboardPage() {
  // Recién terminado el tutorial: señalamos "Crear mi primer hábito"
  const fromTour = Boolean((useLocation().state as { firstHabit?: boolean } | null)?.firstHabit)
  const profile = useProfile()
  const habits = useHabits()
  // Siempre la zona horaria del PERFIL (la misma que usa el servidor), no la del dispositivo
  const timeZone = profile.data?.timezone ?? getUserTimezone()
  const today = useToday(timeZone)
  const [view, setView] = useState<View>('today')
  const isToday = view === 'today'
  const date = isToday ? today : addDays(today, -1)

  // Se piden los registros desde el lunes de la semana de "ayer" hasta hoy: cubre ambas vistas
  const from = weekStart(addDays(today, -1))
  const logs = useHabitLogs(from, today)
  const progress = useProgress()
  const reminders = useReminders()
  const updateReminder = useUpdateReminder()
  const now = useNow()

  // "+20 XP" que vuela a la barra de nivel: la cantidad la dice el servidor en cada toque
  const celebrations = useCelebrations()
  const [greet] = useState(greetOnce) // Xeno saluda al entrar, una vez por sesión
  const addProgress = useAddProgress(from, today, (xpDelta, change) => {
    if (xpDelta !== 0) {
      celebrations.xp(xpDelta, undefined, change.delta > 0 ? change.habit.title : undefined)
    } else if (change.delta > 0 && change.habit.target_value === null && change.date === change.habit.start_date) {
      // El día que se crea un hábito no da XP (regla anti-trampas): se lo explicamos en vez de callar
      celebrations.xp(0, 'Primer día: mañana ya suma XP')
    }
  })

  const items = useMemo(
    () => buildDayItems(habits.data ?? [], logs.data ?? [], date),
    [habits.data, logs.data, date],
  )
  const summary = summarizeDay(items)
  const message = dayMessage(summary, isToday, progress.data?.current_streak ?? 0)
  const allDone = summary.total > 0 && summary.done === summary.total
  const ready = profile.isSuccess && habits.isSuccess && logs.isSuccess

  // Celebración: confeti y baile de la mascota (por el bus) al pasar de "día incompleto" a "día completo".
  // Al abrir la app o cambiar entre Hoy/Ayer no se dispara (solo cuando TÚ completas el día).

  // Datos de un vistazo, resumen semanal y actividad de amigos (0017 y 0012)
  const glance = useTodayGlance()
  const recap = useWeekRecap()
  const friendActivity = useFriendActivity(true)
  const [recapOpen, setRecapOpen] = useState(false)
  const dayRecap = useDayRecap(null)
  const dayPending = dayRecap.isPending || Boolean(dayRecap.data && dayRecap.data.worth && !dayRecap.data.seen)
  const [welcome, setWelcome] = useState<Welcome | null>(null)
  const firstNameForWelcome = profile.data?.display_name.split(' ')[0] ?? ''
  useEffect(() => {
    // El resumen sale una vez por semana; la bienvenida, si vuelves tras unos días (una vez al día)
    // Mientras el resumen de AYER está pendiente, el semanal espera (nunca dos ventanas a la vez)
    if (dayPending) return
    if (recap.isSuccess && takeRecap(recap.data ?? null)) setRecapOpen(true)
  }, [recap.isSuccess, recap.data, dayPending])
  useEffect(() => {
    if (!glance.data || !firstNameForWelcome) return
    const next = welcomeFor(firstNameForWelcome, glance.data.daysAway, today)
    if (next) setWelcome(next) // solo se abre; se cierra con la X
  }, [glance.data, firstNameForWelcome, today])

  // Las recompensas nuevas y las subidas de nivel se celebran en CelebrationProvider (con cola)
  const rewards = useMyRewards()

  // Fotos de logros: aviso "¿Quieres compartir tu progreso?" y panel para publicar
  type ShareTarget = { habitId: string; title: string; dayOffset: 0 | -1; isPrivate: boolean }
  const [sharePrompt, setSharePrompt] = useState<ShareTarget | null>(null)
  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null)
  const recentPosts = useMyRecentPosts(addDays(today, -1))
  const postedKeys = useMemo(
    () => new Set((recentPosts.data ?? []).map((post) => `${post.habit_id}|${post.local_date}`)),
    [recentPosts.data],
  )
  useEffect(() => {
    if (!sharePrompt) return
    const timer = window.setTimeout(() => setSharePrompt(null), 9000) // se va solo si no lo usas
    return () => window.clearTimeout(timer)
  }, [sharePrompt])
  const lastDay = useRef<{ date: string; allDone: boolean } | null>(null)

  useEffect(() => {
    if (!ready) return
    const last = lastDay.current
    if (last && last.date === date && !last.allDone && allDone) {
      // Una vez por día y dispositivo: desmarcar y volver a marcar no repite la celebración
      let stored: string | null = null
      try {
        stored = localStorage.getItem('pg-day-celebrated')
        localStorage.setItem('pg-day-celebrated', date)
      } catch {
        // sin almacenamiento: se celebra como antes
      }
      if (!dayAlreadyCelebrated(stored, date)) celebrations.celebrate({ kind: 'day', done: summary.done, total: summary.total })
    }
    lastDay.current = { date, allDone }
  }, [ready, date, allDone])

  // Xeno reacciona al momento cada vez que completas un hábito de hoy (unos segundos)
  const todayDone = useMemo(
    () => (habits.data ? summarizeDay(buildDayItems(habits.data, logs.data ?? [], today)) : null),
    [habits.data, logs.data, today],
  )
  const [reaction, setReaction] = useState<{ id: number; text: string } | null>(null)
  const reactionTimer = useRef<number | undefined>(undefined)
  const lastDone = useRef<{ date: string; done: number } | null>(null)
  useEffect(() => {
    if (!ready || !todayDone) return
    const last = lastDone.current
    lastDone.current = { date: today, done: todayDone.done }
    if (!last || last.date !== today || todayDone.done <= last.done) return
    const text = reactionFor(todayDone.done, todayDone.total, today)
    window.clearTimeout(reactionTimer.current)
    if (!text) {
      setReaction(null)
      return
    }
    setReaction({ id: Date.now(), text })
    reactionTimer.current = window.setTimeout(() => setReaction(null), 2800)
  }, [ready, todayDone, today])

  useEffect(
    () => () => {
      window.clearTimeout(reactionTimer.current)
    },
    [],
  )

  if (profile.isError || habits.isError || logs.isError) {
    return (
      <LoadError
        what="tu día"
        onRetry={() => {
          void profile.refetch()
          void habits.refetch()
          void logs.refetch()
        }}
      />
    )
  }

  if (!profile.data || !habits.data || !logs.data) {
    return <PageSkeleton />
  }

  const firstName = profile.data.display_name.split(' ')[0]
  const hour = localHour(new Date(), timeZone)
  const greeting = greetingFor(hour)
  // Mediodía en UTC para formatear una fecha "suelta" sin que ninguna zona horaria la mueva de día
  const dateLabel = new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${date}T12:00:00Z`))

  const hasHabits = habits.data.some((habit) => habit.archived_at === null)
  const dailyItems = items.filter((item) => isDailyKind(item.habit))
  const weeklyItems = items.filter((item) => !isDailyKind(item.habit))

  // La mascota mira siempre HOY (aunque estés viendo la pestaña de ayer)
  const todaySummary = isToday ? summary : summarizeDay(buildDayItems(habits.data, logs.data ?? [], today))
  const mascot = mascotMood({
    hasHabits,
    total: todaySummary.total,
    done: todaySummary.done,
    streak: progress.data?.current_streak ?? 0,
    hour,
    date: today,
  })

  const easy = isToday ? easyStart(dailyItems) : null // plan fácil al volver tras unos días

  const nearestReward = rewards.data ? (nextRewards(rewards.data, 1)[0] ?? null) : null
  const recentFriends = (friendActivity.data ?? []).slice(0, 2)

  // Recordatorios pendientes de hoy (y atrasados). Si la tabla aún no existe, la tarjeta simplemente no sale.
  const reminderGroups = groupReminders(reminders.data ?? [], now)
  const pendingReminders = [...reminderGroups.overdue, ...reminderGroups.today]
  const remindersCard = reminders.data && (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Icon name="bell" className="h-5 w-5 text-brand-ink" />
          Recordatorios
        </h2>
        <Link to="/habitos/recordatorios" className="text-sm font-bold text-brand-ink">
          {reminders.data.length === 0 ? 'Añadir' : 'Ver todos'}
        </Link>
      </div>
      {pendingReminders.length === 0 ? (
        <p className="mt-1 text-sm text-muted">Nada pendiente para hoy.</p>
      ) : (
        <ul className="mt-1 divide-y divide-line">
          {pendingReminders.slice(0, 3).map((reminder) => (
            <li key={reminder.id} className="flex items-center gap-3 py-2.5">
              <span
                className={`w-12 shrink-0 text-sm font-bold ${
                  new Date(reminder.due_at) < now ? 'text-danger' : 'text-muted'
                }`}
              >
                {timeLabel(reminder.due_at)}
              </span>
              <span className="min-w-0 flex-1 truncate font-semibold">{reminder.title}</span>
              <button
                type="button"
                aria-label={`Marcar como hecho: ${reminder.title}`}
                onClick={() =>
                  updateReminder.mutate({ id: reminder.id, changes: completeChanges(reminder, new Date()) })
                }
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-line text-transparent transition-all hover:border-brand hover:text-brand-ink active:scale-90"
              >
                <Icon name="check" className="h-4 w-4" />
              </button>
            </li>
          ))}
          {pendingReminders.length > 3 && (
            <li className="pt-2 text-sm text-muted">Y {pendingReminders.length - 3} más.</li>
          )}
        </ul>
      )}
    </Card>
  )

  function change(item: DayItem, delta: number) {
    if (item.checked) return // hecho = cerrado: ni sumar ni quitar
    addProgress.mutate({ habit: item.habit, date, dayOffset: isToday ? 0 : -1, delta })
    // Al completarlo, ofrecemos (sin obligar) compartir una foto
    if (completesHabit(item.value, delta, item.numeric ? item.habit.target_value : 1)) {
      setSharePrompt({ habitId: item.habit.id, title: item.habit.title, dayOffset: isToday ? 0 : -1, isPrivate: item.habit.visibility === 'private' })
    }
  }

  function shareFor(item: DayItem) {
    return {
      shared: postedKeys.has(`${item.habit.id}|${date}`),
      onShare: () => {
        setSharePrompt(null)
        setShareTarget({ habitId: item.habit.id, title: item.habit.title, dayOffset: isToday ? 0 : -1, isPrivate: item.habit.visibility === 'private' })
      },
    }
  }

  function renderRow(item: DayItem) {
    const common = { title: item.habit.title, meta: itemMeta(item), done: item.checked }
    if (item.numeric) {
      return (
        <HabitRow
          key={item.habit.id}
          {...common}
          share={shareFor(item)}
          progress={item.progress}
          counter={{
            onMinus: () => change(item, -item.step),
            onPlus: () => change(item, item.step),
            canMinus: item.value > 0,
          }}
        />
      )
    }
    return (
      <HabitRow
        key={item.habit.id}
        {...common}
        share={shareFor(item)}
        onToggle={() => change(item, item.value >= 1 ? -1 : 1)}
      />
    )
  }

  return (
    <>
      <div className="stagger space-y-5">
        <header className="min-w-0">
          <p className="text-sm text-muted first-letter:uppercase">{dateLabel}</p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {greeting}, {firstName}
          </h1>
        </header>

        {/* "Tu día de ayer está listo" (0027): una vez, discreto, se abre solo si lo tocas */}
        <DayRecapInvite today={today} />

        {/* Bienvenida al volver tras unos días: cálida y sin reproches (se cierra y no vuelve hoy) */}
        {welcome && (
          <Card className="animate-pop-in flex items-center gap-3">
            <Mascot pose="wave" className="h-16 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-bold">{welcome.title}</p>
              <p className="text-sm text-muted">{welcome.text}</p>
              {easy && (
                <button
                  type="button"
                  onClick={() => {
                    change(easy, easy.numeric ? easy.step : 1)
                    setWelcome(null)
                  }}
                  className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1.5 text-sm font-bold text-brand-ink active:scale-95"
                >
                  <Icon name="check" className="h-4 w-4 shrink-0" />
                  <span className="truncate">Empezar por: {easy.habit.title}</span>
                </button>
              )}
            </div>
            <button
              type="button"
              aria-label="Cerrar"
              onClick={() => setWelcome(null)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:text-ink"
            >
              <Icon name="close" className="h-4 w-4" />
            </button>
          </Card>
        )}

        {/* Rachas compartidas: lo primero que se ve al entrar */}
        <HomeStreaks />

        {/* Retos en equipo (0026) y el último relámpago antiguo mientras dure */}
        <HomeTeam />
        <HomeChallenges />


        {!hasHabits ? (
          <Card className="flex flex-col items-center text-center">
            {/* Sin hábitos: Xeno marca su primer hábito (y saluda al entrar, una vez por sesión) */}
            <LiveMascot play={greet} pose="firstHabit" className="h-32" wrapperClassName="mb-2" />
            <h2 className="text-lg font-bold">Aún no tienes hábitos</h2>
            <p className="mt-1 text-muted">Crea el primero y empieza tu racha.</p>
            <Link
              to="/habitos/nuevo"
              className={`mt-4 inline-flex items-center gap-2 btn-primary px-5 py-3 ${fromTour ? 'ob-spotlight' : ''}`}
            >
              <Icon name="plus" className="h-5 w-5" />
              Crear mi primer hábito
            </Link>
          </Card>
        ) : (
          <>
            {/* TU DÍA: progreso, XP de hoy, racha y nivel en una sola tarjeta, con Xeno */}
            <Card className="relative overflow-hidden">
              <div className="flex items-center gap-4">
                <ProgressRing value={summary.percent} size={104} stroke={10} tone={allDone ? 'good' : 'brand'}>
                  <span className="text-2xl font-bold">{summary.total === 0 ? '—' : `${summary.percent}%`}</span>
                  <span className="text-xs text-muted">{isToday ? 'de hoy' : 'de ayer'}</span>
                </ProgressRing>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-bold leading-tight">{message.title}</h2>
                  <p key={reaction ? reaction.id : mascot.text} className="animate-pop-in mt-1 text-sm text-muted">
                    {isToday ? (reaction?.text ?? mascot.text) : message.text}
                  </p>
                </div>
                {/* Xeno: saluda al entrar, reacciona a tus hábitos y de vez en cuando hace algún gesto */}
                <LiveMascot
                  play={greet}
                  preload={PRELOAD_HOME}
                  pose={homePose(mascot.mood, progress.data?.current_streak ?? 0)}
                  personality={homePersonality(mascot.mood, progress.data?.current_streak ?? 0, hour)}
                  className="h-16 min-[400px]:h-20"
                  wrapperClassName="shrink-0"
                />
              </div>

              <div className="mt-4 flex flex-wrap gap-2 text-sm font-bold">
                <span className="flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1.5 text-accent-ink">
                  <Icon name="bolt" className="h-4 w-4" />+{glance.data?.xpToday ?? 0} XP hoy
                </span>
                {progress.data && (
                  <span className="flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1.5 text-brand-ink">
                    <Icon name="flame" className="h-4 w-4" />
                    {streakLabel(progress.data.current_streak)}
                  </span>
                )}
                <span className="flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-muted">
                  {summary.done}/{summary.total} hechos
                </span>
              </div>
              {progress.data && (
                <LevelBar
                  className="mt-3"
                  level={progress.data.level}
                  xpIntoLevel={progress.data.xp_into_level}
                  xpLevelSize={progress.data.xp_level_size}
                />
              )}
            </Card>

            {/* La recompensa más cercana: un objetivo claro y alcanzable */}
            {nearestReward && (
              <Link
                to="/logros"
                className="flex items-center gap-3 rounded-3xl border-2 border-line bg-surface p-3 pr-4 transition-transform active:scale-[0.98]"
              >
                <KindPreview
                  kind={nearestReward.kind}
                  id={nearestReward.id}
                  rarity={nearestReward.rarity}
                  metric={nearestReward.metric}
                  locked={false}
                  size={44}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">Próxima recompensa: {nearestReward.title}</span>
                  <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <span className="block h-full rounded-full bg-brand" style={{ width: `${nearestReward.percent}%` }} />
                  </span>
                  <span className="mt-1 block text-xs text-muted">{remainingText(nearestReward)}</span>
                </span>
                <span className="text-xl text-muted" aria-hidden="true">›</span>
              </Link>
            )}

            {addProgress.isError && (
              <p className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
                {friendlyProgressError(errorMessage(addProgress.error))}
              </p>
            )}

            <div className={`grid grid-cols-1 gap-5 ${weeklyItems.length > 0 ? 'lg:grid-cols-3' : ''}`}>
              <div className={`min-w-0 space-y-5 ${weeklyItems.length > 0 ? 'lg:col-span-2' : ''}`}>
                {dailyItems.length > 0 && (
                  <Card>
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <h2 className="text-lg font-bold">{isToday ? 'Tus hábitos de hoy' : 'Tus hábitos de ayer'}</h2>
                      {/* Ayer solo para corregir algo que olvidaste marcar */}
                      <button
                        type="button"
                        onClick={() => setView(isToday ? 'yesterday' : 'today')}
                        className="text-sm font-bold text-brand-ink text-right"
                      >
                        {isToday ? '¿Olvidaste algo ayer?' : 'Volver a hoy'}
                      </button>
                    </div>
                    <div className="divide-y divide-line">{dailyItems.map(renderRow)}</div>
                  </Card>
                )}

                {isToday && pendingReminders.length > 0 && remindersCard}

                {/* Qué hacen tus amigos (lo último, en pequeño) */}
                {isToday && recentFriends.length > 0 && (
                  <Card>
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="text-lg font-bold">Tus amigos</h2>
                      <Link to="/amigos" className="text-sm font-bold text-brand-ink">
                        Ver más
                      </Link>
                    </div>
                    <ul className="mt-1 divide-y divide-line">
                      {recentFriends.map((item) => (
                        <li key={`${item.itemType}-${item.itemId}`}>
                          <Link to={`/amigos/${item.userId}`} className="flex items-center gap-3 py-2.5">
                            <Avatar
                              name={item.name}
                              color={item.avatarColor}
                              photo={item.avatarPath}
                              className="h-9 w-9 text-sm"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold">{activityText(item)}</span>
                              <span className="block text-xs text-muted">
                                {timeAgo(item.createdAt)}
                                {item.photoPath && ' · con foto'}
                              </span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </Card>
                )}
              </div>

              {weeklyItems.length > 0 && (
                <Card className="min-w-0 self-start">
                  <h2 className="mb-1 text-lg font-bold">Esta semana</h2>
                  <div className="divide-y divide-line">{weeklyItems.map(renderRow)}</div>
                </Card>
              )}
            </div>
          </>
        )}
      <WeekRecapSheet recap={recap.data ?? null} open={recapOpen} onClose={() => setRecapOpen(false)} />
    </div>
      {sharePrompt && !shareTarget && (
        <div
          key={sharePrompt.habitId}
          role="status"
          className="animate-sheet fixed inset-x-3 bottom-24 z-40 mx-auto flex max-w-md items-center gap-3 rounded-3xl border-2 border-line bg-surface p-3 pl-4 shadow-2xl lg:bottom-6"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-ink">
            <Icon name="camera" className="h-5 w-5" />
          </span>
          <p className="min-w-0 flex-1 text-sm">
            <span className="block font-bold">¿Quieres compartir tu progreso?</span>
            <span className="block truncate text-muted">{sharePrompt.title}</span>
          </p>
          <button
            type="button"
            onClick={() => {
              setShareTarget(sharePrompt)
              setSharePrompt(null)
            }}
            className="btn-primary shrink-0 px-4 py-2 text-sm"
          >
            Compartir
          </button>
          <button
            type="button"
            onClick={() => setSharePrompt(null)}
            aria-label="Ahora no"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:text-ink"
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
      )}
      <SharePostSheet target={shareTarget} onClose={() => setShareTarget(null)} />
    </>
  )
}
