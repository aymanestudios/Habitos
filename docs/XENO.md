# Xeno — la mascota de Progress&Go

Xeno sustituye al panda rojo en toda la app. Se usan **exactamente** los archivos oficiales (9 animaciones + icono): no se ha dibujado ni inventado nada.

## Recursos

**Animaciones** (`public/xeno/`): los 9 GIF oficiales convertidos a **WebP animado sin pérdida**. Son idénticos píxel a píxel (comprobado fotograma a fotograma sobre fondo blanco y negro), mantienen la transparencia y pesan ~25 % menos (≈ 180–240 KB cada uno). Cada clip tiene además un fotograma estático (`-still`, ≈ 20 KB).
Todos comparten el mismo encuadre (382×406): Xeno mide siempre lo mismo y apoya los pies en el mismo sitio, así que cambiar de clip no mueve la página. Los GIF ya venían con fondo transparente y bordes limpios (sin halo), también en modo oscuro.

| Clip | Qué hace | Duración de una vuelta |
|---|---|---|
| `idle` | Reposo alegre (se balancea) | 1.26 s |
| `jump` | Salto de alegría | 0.90 s |
| `wave` | Saluda con la mano | 1.08 s |
| `checklist` | Lista de tareas con checks | 1.26 s |
| `trophy` | Levanta un trofeo | 1.17 s |
| `magic` | Gira con una gema mágica | 1.08 s |
| `read` | Lee un libro y tiene una idea | 1.53 s |
| `calm` | Medita tranquilo | 1.62 s |
| `sleep` | Duerme en un cojín | 1.98 s |

**Icono** (`public/icons/`), generado del icono oficial:
- `xeno-192.png`, `xeno-512.png`: icono redondeado (las esquinas negras del original pasan a transparentes).
- `xeno-apple-touch-180.png`: a sangre (sin esquinas), porque iPhone recorta él solo.
- `xeno-maskable-512.png`: Android adaptativo. El icono se reduce al 85 % sobre un fondo continuo del mismo turquesa, para que Xeno quede dentro de la zona segura (círculo del 80 %) y no se recorte.
- `xeno-favicon-32/64.png`: pestaña del navegador.

Los archivos tienen **nombres nuevos** y el Service Worker sube a `v5`: ni el navegador ni la PWA instalada pueden seguir enseñando el icono viejo de su caché. Ojo: en un iPhone con la app **ya instalada** en la pantalla de inicio, iOS no cambia el icono solo. Hay que quitarla y volver a añadirla.

## Cómo funciona (el controlador)

1. **Avisos** (`mascotBus.ts`): las pantallas y vigilantes llaman a `visualEvent(evento, clave)` solo cuando el servidor confirma algo (XP de un toque, nivel nuevo, logro nuevo, aportación de tu compañero/a…). La **clave** identifica el evento real (`level:7`, `rewards:…`): el mismo evento nunca hace reaccionar dos veces, aunque se recarguen los datos.
2. **Qué toca** (`mascotStates.ts`): cada evento se traduce a un estado (clip + vueltas + prioridad).
3. **Prioridades**: 0 reposo · 1 hábitos, XP, mensajes · 2 objetivos y logros · 3 nivel, retos y grandes celebraciones. Una menor no interrumpe a una mayor; una igual sustituye (dos hábitos seguidos = dos saltos).
4. **Reproducir** (`LiveMascot.tsx`): siempre hay **un** Xeno en reposo cargado. La reacción se pone encima, en la misma caja, y no se muestra hasta estar decodificada: nunca hay un hueco en blanco ni parpadeo. Cada reacción empieza en su primer fotograma (URL propia sobre el clip ya descargado, sin volver a la red) y la URL se libera al acabar.
5. **Volver al reposo**: al acabar la reacción, la capa desaparece y Xeno se "asienta" con un pequeño rebote.
6. **Celebraciones grandes** (ventanas de nivel, equipo, día completo y logro épico): las coordina la cola de `CelebrationProvider` (nunca hay dos a la vez) y llevan su propio Xeno. Mientras, el Xeno de Inicio no compite.

Rendimiento:
- Nada se descarga al abrir la web: primero sale el fotograma estático y el animado solo si Xeno se ve.
- Cada clip se descarga una vez y se queda en memoria. En Inicio se precargan, con el navegador libre, solo las reacciones probables (salto y trofeo).
- Fuera de pantalla: sin animación ni reacciones.
- **Siempre en movimiento**: el clip se repite sin pausas y encima Xeno flota y respira con un movimiento suave a 60 fps (`.xeno-alive`). Así se ve fluido aunque los clips oficiales solo tengan 9 fotogramas (5–8 por segundo). Las reacciones se funden (180 ms) al volver al reposo. (Si quieres pausas otra vez: `rounds` en `Mascot`.)
- Con **reducir movimiento**: solo dibujos estáticos (la reacción cambia de dibujo un momento), sin rebotes ni descargas de clips.

### Estados del controlador
| Estado | Clip | Vueltas | Duración | Prioridad | Movimiento extra |
|---|---|---|---|---|---|
| `idle` | idle | bucle (reposo) | — | 0 | — |
| `sleepy` | sleep | bucle (reposo) | — | 0 | — |
| `curious` | read | 1 | 1.53 s | 0 | — |
| `happy` | jump | 1 | 0.90 s | 1 | — |
| `excited` | jump | 2 | 1.80 s | 1 | — |
| `checklist` | checklist | 1 | 1.26 s | 1 | — |
| `welcome` | wave | 1 | 1.08 s | 1 | — |
| `encourage` | calm | 1 | 1.62 s | 1 | — |
| `teamProgress` | jump | 1 | 0.90 s | 1 | — |
| `celebrate` | trophy | 2 | 2.34 s | 2 | — |
| `reward` | magic | 1 | 1.08 s | 2 | mascot-pop |
| `achievement` | trophy | 2 | 2.34 s | 2 | mascot-pop |
| `levelUp` | magic | 2 | 2.16 s | 3 | mascot-pop |
| `bigLevel` | magic | 3 | 3.24 s | 3 | mascot-pop-big |
| `teamSuccess` | jump | 3 | 2.70 s | 3 | mascot-pop |

## Las 40 animaciones
Fuente de verdad: `src/features/mascot/xenoAnimations.ts` (esta tabla se genera de ahí).
- **lista**: tiene clip oficial propio y está conectada.
- **alternativa**: está conectada, pero con un clip oficial pensado para otra cosa.
- **preparada**: tiene clip asignado, pero la app aún no emite ese evento.
- **pendiente**: falta el asset, así que no se reproduce nada.

| # | Animación | Estado | Clip oficial | Prioridad | Qué la activa |
|---|---|---|---|---|---|
| 01 | Idle normal | lista | idle | 0 | Xeno visible sin nada que hacer (Inicio y resto de pantallas) |
| 02 | Parpadeo | pendiente | — | 0 | Falta clip propio (el reposo ya incluye un gesto de ojos cerrados) |
| 03 | Mirada curiosa | pendiente | — | 0 | Falta clip |
| 04 | Estiramiento | pendiente | — | 0 | Falta clip |
| 05 | Dormido | lista | sleep | 0 | Ánimo "dormido/descanso" en Inicio, Recordatorios sin nada pendiente, pantallas de error |
| 06 | Hábito completado | lista | jump | 1 | El servidor confirma XP por marcar un hábito |
| 07 | Varios hábitos completados | preparada | checklist | 1 | Sin evento propio todavía (cada hábito usa la 06) |
| 08 | Todos los hábitos completados | alternativa | trophy | 2 | Día completo (una vez por día y dispositivo) |
| 09 | Crear primer hábito | lista | wave | 1 | Pantalla sin hábitos (Inicio y Hábitos): saluda al aparecer |
| 10 | Crear nuevo hábito | lista | checklist | 1 | Reposo de Xeno en Inicio mientras vas con tus hábitos |
| 11 | Objetivo importante alcanzado | preparada | trophy | 2 | La app no tiene "objetivos importantes" aparte del día completo |
| 12 | Ánimo tras un día difícil | lista | calm | 1 | Ánimo "preocupado" en Inicio y cierre flojo de "Tu día" (nunca castigo) |
| 13 | Ganar XP | alternativa | jump | 1 | XP > 0 confirmado por el servidor (mismo clip que la 06) |
| 14 | Ganar mucho XP | alternativa | jump | 1 | XP ≥ 25 de golpe: salto doble |
| 15 | Subir de nivel | alternativa | magic | 3 | Nivel nuevo del servidor (una vez por dispositivo): ventana de nivel |
| 16 | Nivel importante | alternativa | magic | 3 | Nivel múltiplo de 5 (5, 10, 15…): entrada más grande y más vueltas |
| 17 | Conseguir una recompensa | lista | magic | 2 | Logro/insignia común o rara nueva del servidor |
| 18 | Recompensa especial | alternativa | trophy | 2 | Logro épico o legendario nuevo |
| 19 | Iniciar una racha | preparada | jump | 1 | La app aún no avisa de eventos de racha (sin tocar reglas) |
| 20 | Mantener una racha | preparada | jump | 1 | Ídem |
| 21 | Hito de racha | preparada | trophy | 2 | Ídem (usar los hitos reales de fireRules) |
| 22 | Racha compartida | preparada | jump | 1 | Ídem |
| 23 | Gran récord de constancia | preparada | trophy | 2 | Ídem (hoy sale como logro si el servidor lo concede) |
| 24 | Solicitud de amistad recibida | preparada | wave | 1 | Solo se sabe al consultar datos: no se anima por consultas |
| 25 | Nueva amistad confirmada | preparada | jump | 1 | Con amigos ya no se muestra Xeno en Amigos |
| 26 | Invitación a un reto | preparada | wave | 1 | Ídem que la 24 |
| 27 | Progreso en reto conjunto | alternativa | jump | 1 | Aviso confirmado de aportación de tu compañero/a (una vez) |
| 28 | Reto cooperativo completado | alternativa | jump | 3 | Reto completado (servidor): ventana de equipo |
| 29 | Muy feliz | lista | jump | 1 | Reutilizada: mucho XP, ánimo "fiesta" en Inicio |
| 30 | Sorprendido | pendiente | — | 1 | Falta clip |
| 31 | Confundido | pendiente | — | 1 | Falta clip |
| 32 | Motivador | alternativa | checklist | 1 | Inicio con hábitos pendientes, onboarding de hábitos |
| 33 | Cansado | alternativa | sleep | 0 | Ánimo "dormido" (mismo clip que la 05) |
| 34 | Curioso | lista | read | 0 | Estadísticas, historial de días |
| 35 | Cariñoso | alternativa | calm | 1 | Mismo clip que la 12 |
| 36 | Bienvenida | lista | wave | 1 | Entrar en la app: una vez por sesión |
| 37 | Onboarding | alternativa | wave | 1 | Guía del tutorial (cada paso usa el clip de su tema) |
| 38 | Resumen diario | lista | read | 1 | Abrir "Tu día" (opcional, una vez por día) |
| 39 | Logro especial | lista | trophy | 2 | Logro épico/legendario y página de Logros |
| 40 | Gran celebración | pendiente | — | 3 | Falta el clip "más espectacular" (hoy los niveles importantes usan la 16) |

Total: **12 listas**, **12 con clip alternativo**, **10 preparadas** (sin evento en la app todavía), **6 pendientes de asset**.

## Dónde sale Xeno
| Sitio | Clip |
|---|---|
| Inicio (tarjeta "Tus hábitos") | según tu día: `wave` (sin hábitos), `checklist` (en marcha), `jump` (día completo), `calm` (se acaba el día), `sleep` (mañana o día libre). Saludo `wave` al entrar (1 vez por sesión) |
| Inicio vacío, Hábitos vacío, Amigos vacío, Retos vacío | `wave` |
| Estadísticas vacías, historial de días, "Tu día" (aviso) | `read` |
| Recordatorios sin nada pendiente, pantallas de error | `sleep` |
| Logros, retos relámpago | `trophy` |
| Ticket de cápsula | `magic` |
| Perfil (tarjeta "Tu compañero") | `idle` |
| Login | `wave` |
| Onboarding | hábitos `checklist`, XP `magic`, rachas `jump`, amigos `wave`, logros `trophy`, perfil `read` |
| Tu día | intro `read` + saludo · XP (`levelUp` si subiste, si no salto doble) · equipo · cierre (`calm` si fue flojo: ánimo, nunca reproche) |
| Ventanas de celebración | nivel `magic` (más grande cada 5 niveles) · logro épico `trophy` · equipo `jump` · día completo `trophy` |

## Skins (importante)
Las 5 skins de colección (`public/skins`) son dibujos del **panda**. **No se ha borrado nada**: siguen siendo de cada usuario y se ven en Logros. Pero **ya no visten a la mascota**: Xeno sale siempre como Xeno. Los textos se han cambiado para no prometer lo contrario.
Propuesta segura: dibujar las 5 skins sobre Xeno y **reutilizar los mismos identificadores**. Así cada usuario conserva lo que desbloqueó, sin migración ni cambios en Supabase. Cuando existan, basta con que `Mascot` vuelva a pintar la skin equipada.

## Añadir o cambiar una animación (sin tocar la arquitectura)
1. Convierte el GIF oficial: `python3 scripts/xeno-convert.py mi.gif nombre` (crea el animado y el estático en `public/xeno`, e imprime la duración).
2. Añádelo a `CLIPS` en `xenoClips.ts` (src, still, ms, label) y su nombre a `XenoClip`.
3. Usa el clip en un estado de `mascotStates.ts` (o crea uno con su prioridad y vueltas).
4. En `xenoAnimations.ts`, cambia la fila correspondiente a `lista` con su clip y estado (la prueba comprueba que encajen).
5. Si es un evento nuevo, añádelo a `VisualEvent`/`stateForEvent` y llama a `visualEvent(evento, clave)` donde el servidor lo confirme.

## Probado / no probado
Probado aquí:
- Conversión sin pérdida.
- Reglas, prioridades, catálogo (40 filas coherentes) y existencia de todos los archivos.
- Controlador en Chrome real con los clips: reposo; reacción sin hueco; XP negativo sin reacción; prioridad del nivel; clave repetida ignorada; Xeno fuera de pantalla quieto; movimiento continuo sin pausas; URLs liberadas; reducir movimiento.
- Capturas en claro y oscuro de Inicio, pantallas vacías, nivel, logro épico, equipo, día completo y "Tu día".
- Iconos en círculo, squircle y fondo oscuro.
- Typecheck aproximado.

No probado aquí (sin red para `npm ci`):
- `npm run typecheck`/`build` reales.
- Un móvil real (iOS/Android), la PWA instalada y el cambio de icono en la pantalla de inicio.
- Avisos push con el icono nuevo.
