# Animaciones y mascota reactiva

## Qué hay (auditoría)
- **Sin librerías de animación**: todo es CSS (`@keyframes` con `transform`/`opacity`) y la Web Animations API (el "+XP" que vuela, `features/celebrations/xpFlyer.ts`).
- **Celebraciones**: `features/celebrations/` (cola con prioridades, 3 intensidades, no se repiten al recargar: ver `docs/CELEBRACIONES.md`).
- **Mascota**: 6 poses en imagen (`public/mascota/*.webp`) y las skins animadas por capas (`features/skins`). La fuente de verdad (XP, niveles, logros, retos) sigue siendo Supabase.

## Qué se ha hecho ahora
`features/mascot/` (la mascota reacciona, sin tocar ninguna regla de XP ni de niveles):

| Archivo | Qué hace |
| --- | --- |
| `mascotStates.ts` | Estados (`idle, happy, excited, celebrate, sleepy, encourage, levelUp, achievement, teamSuccess`), prioridades, eventos visuales y regla de "¿interrumpe o no?". Sin React. |
| `mascotBus.ts` | Un solo sitio donde la mascota se entera de lo que pasa. La reacción dura lo que dice su estado y vuelve sola al reposo. |
| `LiveMascot.tsx` | La mascota que reacciona (pose + movimiento). Pausa los bucles fuera de pantalla. Sirve con la imagen y con skins. |

Quién avisa: `CelebrationProvider` → `XP_GAINED` (solo si el servidor confirma XP > 0: `happy`; ≥ 25 XP: `excited`), `DAILY_GOAL_COMPLETED` (`celebrate`), `ACHIEVEMENT_UNLOCKED` (`achievement`). Las celebraciones de nivel y de equipo llevan su propia mascota (`levelUp`, `teamSuccess`). Quitar XP al desmarcar **no** hace reaccionar a la mascota.

Eventos: no se repiten al refrescar porque solo se emiten cuando el servidor confirma algo nuevo (XP de un toque, nivel/logros/retos "no vistos" en este dispositivo).

## Decisiones (y por qué)
- **Rive: NO integrado todavía.** La mascota son imágenes planas, no tiene piezas (cuerpo, orejas, cola, ojos…) en capas editables, y Rive anima huesos y formas, no una foto. No se ha inventado ningún `.riv`. Además, en este entorno no hay red para instalar el CLI ni el runtime, así que no se pudo comprobar. **Lo que haría falta**: la mascota dibujada en vectores o PNG separados por partes (cabeza, ojos/párpados, orejas, brazos, cuerpo, cola) y el `.riv` hecho en el editor de Rive con una State Machine con los mismos nombres de estado. Cuando exista, solo cambia `LiveMascot.tsx`; los estados y el bus ya valen.
- **Motion for React: NO añadido.** Ya hay un sistema propio (CSS + WAAPI) que cubre cola, XP volador, barra y celebraciones usando solo `transform`/`opacity`. Añadir Motion duplicaría sistema y suma peso al paquete, y aquí no se podía instalar ni probar el build. Si quieres springs físicos de verdad, se añade `motion` con `LazyMotion` en un paso aparte.
- **Alternativa temporal de calidad**: cambio de pose + movimientos con squash & stretch (ver `@keyframes mascot-*` en `src/styles/index.css`). Con "reducir movimiento" el sistema apaga los movimientos y queda solo el cambio de pose.

## Probado / no probado
- Probado: reglas de estados y prioridades (`node --experimental-strip-types`), typecheck aproximado, y los fotogramas de los 7 movimientos renderizados en Chrome.
- **No probado**: `npm run typecheck`/`build` reales, rendimiento en un móvil de gama media, modo oscuro y accesibilidad con lector de pantalla.

## Segunda tanda
- **Muelles sin librerías**: `--ease-spring` y `--ease-spring-soft` (curvas `linear()` con respaldo `cubic-bezier`) en `index.css`. Los usan los botones al soltar y la barra de retos.
- **Saludo al entrar**: la mascota de Inicio salta una vez por sesión (`greetOnce`, `sessionStorage`).
- **"Tu día"**: el panda reacciona en cada escena (saluda, se emociona con el XP, celebra la subida de nivel o el reto, anima si el día fue flojo). Sin mensajes culpabilizadores.
- **Retos en equipo**: la barra conjunta crece con muelle y tiene hitos (25/50/75 %) que se encienden al pasarlos.
- **Estados vacíos con personalidad**: Hábitos, Amigos, Estadísticas, Recordatorios y Retos usan la mascota viva (anima o saluda al aparecer, reposo suave después).

## Sigue sin poder hacerse aquí
- **Rive**: necesita la mascota dibujada por partes y el `.riv` hecho en el editor de Rive. No se puede generar de forma fiable desde aquí.
- **Motion for React**: este entorno no tiene red para instalar paquetes. Los muelles CSS cubren lo necesario sin añadir peso.
- **Build real y prueba en móvil**: hay que comprobarlos tras `npm run build` en tu PC.
