# Xeno — la mascota de Progress&Go

Xeno acompaña al usuario por toda la app. Todo sale de los **GIF oficiales** (`Xeno_Animaciones_ProgressAndGo_2.zip`). No se ha dibujado, generado ni inventado nada.

## Recursos (auditoría)
El zip trae **76 GIF**, todos con transparencia en todos los fotogramas salvo uno:
- **9** ya estaban integrados (mismos píxeles): `idle`, `sleep`, `checklist`, `jump`, `read`, `calm`, `magic`, `wave` y `trophy`. Se han regenerado con el nuevo sistema.
- **63** son nuevos y están integrados.
- **4** de `08_extras_y_pruebas` **no se usan**: tres mezclan varias acciones en una sola secuencia (no sirven como estado) y uno tiene fondo turquesa opaco.

En total hay **72 clips**. Algunos son variantes parecidas, pero distintas a la vista (p. ej. varios saltos, tres de proteger la llama). Se conservan para dar variedad: cada evento elige uno de su grupo sin repetir el anterior. No hay duplicados exactos.

**Formato**: WebP animado **sin pérdida**, con los mismos píxeles, colores, tiempos y transparencia que el GIF. Cada clip se recorta a su contenido y tiene además su primer fotograma estático (`-still`, ~20 KB). Son ≈ 150–320 KB por clip (17 MB entre los 72), pero **nunca se descargan todos**: solo los que se usan.

**Tamaño de Xeno**: los GIF vienen dibujados a tres escalas distintas (lienzos de 418, ~315 y ~271×482 px). **No se reescalan los archivos**, porque perderían calidad. `scripts/xeno-build.py` mide cada clip (ancho de branquias en un fotograma neutro) y guarda cuánto ocupa y dónde va dentro de una caja cuadrada común (`xenoClipData.ts`, generado). Así Xeno mide lo mismo con cualquier clip y apoya los pies en el mismo sitio. Hay tres clips corregidos a mano porque Xeno está dibujado más pequeño en ellos: `magic`, `jumpStars` y `trophy`.

## Arquitectura (sin duplicar nada)
| Pieza | Archivo | Qué hace |
|---|---|---|
| Datos | `xenoClipData.ts` (generado) + `xenoClips.ts` | Duración real, fotogramas y colocación de cada clip |
| Registro | `xenoAnimations.ts` | Ficha de cada clip (tipo, eventos, prioridad, precarga, reducir movimiento) y el catálogo de 40 |
| Estados | `mascotStates.ts` | Qué grupo de clips usa cada estado, vueltas y prioridad; qué evento activa cada estado; clips propios por hábito |
| Controlador | `mascotBus.ts` | Recibe los eventos, filtra duplicados por clave, decide prioridad y elige el clip (todos los Xeno ven el mismo) |
| Componente | `components/Mascot.tsx` | Pinta un clip: estático al instante, animado solo si se ve |
| Xeno vivo | `LiveMascot.tsx` | Reposo en bucle + reacciones encima + gestos de personalidad |
| Carga | `clipLoader.ts` | Descarga cada clip una vez, la precarga discreta y una URL propia por reproducción |
| Cabecera | `components/PageHeader.tsx` | `mascot={ pose, personality, reacts }`: Xeno compacto en cualquier página |

**Duraciones**: cada reacción dura **exactamente** la suma de los tiempos de sus fotogramas × vueltas. Medido en Chrome: 1570 ms para un clip de 1560 ms. Así Xeno nunca cambia de pose antes de tiempo ni desaparece. Cada reproducción empieza en el fotograma 1, porque usa su propia URL `blob:` sobre el clip ya descargado (sin volver a la red). No se intenta pausar ni reiniciar el WebP con APIs, porque los formatos animados en `<img>` no lo permiten de forma fiable. Entra con un fundido y un pequeño rebote, y al acabar se funde en 220 ms con el reposo, que ya está debajo.

## Prioridades
| Nivel | Qué | Ejemplos |
|---|---|---|
| 1 Reposo | Bucles y gestos | respirar, parpadear, mirar |
| 2 Interacciones | Lo normal | hábito, XP, saludo, recordatorio hecho, aportación al reto |
| 3 Logros importantes | Hitos | día completo, logros, hitos del reto (25/50/75 %), reto aceptado, amistad nueva |
| 4 Grandes celebraciones | Lo más especial | subir de nivel, logro legendario, reto completado |

- Una reacción **menor no interrumpe** a una mayor (se descarta, es una reacción, no una celebración).
- Una **igual sustituye** a la anterior: dos hábitos seguidos dan dos reacciones, nunca superpuestas.
- Las celebraciones **grandes** (ventanas de nivel, logro, reto y día completo) van por la **cola** de `CelebrationProvider`: nunca se superponen ni se pierden.

### Estados
| Estado | Qué lo activa | Clips (se elige uno, sin repetir) | Vueltas | Prioridad | Extra |
|---|---|---|---|---|---|
| `idle` | Reposo (sin eventos) | `breathe` | bucle | 1 | — |
| `personality` | Gesto ocasional en reposo (22–45 s, nunca si estás tocando la app) | `blink`, `look` | 1 | 1 | — |
| `happy` | XP < 25 confirmado por el servidor (hábito sin animación propia) | `habitDone`, `thumbsUp`, `jumpJoy`, `clap`, `checkMark`, `jumpLand` | 1 | 2 | — |
| `habit` | Hábito completado con animación propia por su nombre (agua, leer, correr…) | `habitDone` | 1 | 2 | — |
| `excited` | XP ≥ 25 de golpe | `jumpStars`, `jumpBoost`, `jumpSparkle`, `coin` | 1 | 2 | — |
| `welcome` | Entrar en la app (1 vez por sesión) y empezar "Tu día" | `wave` | 2 | 2 | — |
| `encourage` | Cierre de un día flojo en "Tu día" (ánimo, nunca castigo) | `cheer`, `flameRecover`, `calm` | 1 | 2 | — |
| `taskDone` | Completar un recordatorio | `laptopDone`, `checkMark`, `thumbsUp` | 1 | 2 | — |
| `teamProgress` | Aportación confirmada de tu compañero/a | `clap`, `jumpWink` | 1 | 2 | — |
| `teamMilestone` | Tu aportación hace pasar el reto del 25/50/75 % | `jumpSparkle`, `jumpStars` | 1 | 3 | — |
| `teamAccepted` | Aceptas un reto en equipo | `challenge` | 1 | 3 | — |
| `friendAdded` | Aceptas una solicitud de amistad | `highFive` | 1 | 3 | — |
| `celebrate` | Día completo (1 vez por día y dispositivo) | `checklistCrown`, `trophy` | 1 | 3 | — |
| `reward` | Logro común nuevo | `chestStar`, `coin` | 1 | 3 | mascot-pop |
| `rewardRare` | Logro especial o épico nuevo | `chestGem` | 1 | 3 | mascot-pop |
| `rewardLegend` | Logro legendario nuevo | `chestLegend` | 1 | 4 | mascot-pop |
| `achievement` | Insignia especial (ventana) | `trophyGet`, `trophy` | 1 | 3 | mascot-pop |
| `levelUp` | Subida de nivel (1 vez por nivel y dispositivo) | `levelUp` | 1 | 4 | mascot-pop |
| `bigLevel` | Nivel importante: múltiplo de 5 | `crown` | 1 | 4 | mascot-pop-big |
| `teamSuccess` | Reto en equipo completado (servidor) | `highFive` | 2 | 4 | mascot-pop |
| `oops` | Error de conexión al cargar | `clumsy` | 1 | 2 | — |

## Cómo se evitan las repeticiones
- **Clave por evento real**: `level:7`, `rewards:<ids>`, `friend:<id>`, `team-accepted:<id>`, `team-mark:<id>:<hito>`, `team-news:…`. Si llega dos veces, se ignora.
- **Nivel**: se guarda el nivel más alto visto en el dispositivo. Desmarcar y volver a marcar un hábito no repite la celebración.
- **Día completo**: una vez por día y dispositivo.
- **Logros y retos**: los vigilantes guardan los ya vistos en el dispositivo; recargar no los repite.
- **Saludo**: una vez por sesión, nunca por recargar datos ni por un render.
- **Solo eventos confirmados**: las reacciones salen cuando el servidor responde (XP del toque, amistad aceptada, reto aceptado, aportación guardada), nunca por actualizaciones optimistas ni por consultar datos.

## Personalidad
Cuando Xeno está a la vista y en reposo, hace de vez en cuando un gesto de su lista (parpadear, mirar, jugar con su llama, bostezar de noche…):
- Cada **22–45 s**, al azar.
- **Nunca** si has tocado, tecleado o hecho scroll en los últimos 8 s.
- **Nunca** fuera de pantalla ni con "reducir movimiento".

## Dónde sale Xeno (y qué hace)
| Sección | Reposo | Gestos | Reacciona a |
|---|---|---|---|
| Inicio | según tu día: `firstHabit` (sin hábitos), `drowsy` (antes de las 9), `breathe`, `idle`, `checklist` (70 %), `jump` / `flameDance` (día completo sin/con racha), `flameShield` (racha en peligro por la noche), `readCalm` (día libre) | parpadear, mirar, salto; con racha, juegos con la llama; bostezo de mañana/noche | saludo 1/sesión, hábitos (clip propio por nombre), XP, logros pequeños |
| Hábitos | cabecera `plan`; vacío `checklistAppear` | lista con lápiz, abrazar la lista, escribir tareas | — |
| Estadísticas | cabecera `readLearn`; vacío `curious` | idea con la llama, huellas, mirar | — |
| Amigos | cabecera `wave`; sin amigos `wave` grande | guiño, alegría | amistad aceptada (`highFive`) |
| Retos en equipo | `challenge`; con invitación pendiente `surprise` | — | reto aceptado, aportaciones, hitos 25/50/75 %, reto completado |
| Logros | `trophyGet`; sin ninguno `chestStar` | asombro con el cristal | — |
| Perfil | tarjeta "Tu compañero" con `breathe` | parpadear, mirar, saludar | — |
| Recordatorios | cabecera `writeTasks`; vacío `sleep` | portátil, lista con lápiz | recordatorio hecho |
| Login | `wave`; recién registrado `cheer` | — | — |
| Tutorial | bienvenida `wave` · hábitos `checkMark` · XP `levelUp` · rachas `flameDance` · amigos `highFive` · logros `chestStar` · perfil `readLearn` · final `crown` | — | — |
| Tu día | saludo `read`+`wave` · hábitos `showChecklist`/`checklistPencil` · XP `coin` (o `magic` + subida de nivel) · racha `flameStar` (récord) / `flameHug` / `flameRecover` · retos `highFive`/`challenge` · cierre `crown`/`jumpStars` (gran día), `thumbsUp` (normal), `flameRecover` + ánimo (flojo) | — | — |
| Celebraciones | nivel `levelUp` (cada 5 niveles `crown`) · logro especial `trophyGet`, legendario `chestLegend` · reto `highFive` · día completo `checklistCrown`/`trophy` | — | — |
| Errores | error de carga `clumsy` (el mensaje y el botón de reintentar siguen ahí); pantalla de error: fotograma de `clumsy` | — | — |

En cada pantalla hay como mucho un Xeno grande, o uno compacto en la cabecera, y el de la cabecera se oculta cuando sale el del estado vacío. En Amigos conviven el de la cabecera y el de la tarjeta de retos, pero cada uno solo reacciona a lo suyo (`reacts`). Las cargas cortas siguen usando los indicadores de siempre.

**Hábitos con animación propia** (por el nombre, sin tildes ni mayúsculas): agua → `water`; leer → `readLearn`; correr/pasos/caminar → `runAcross`; gym/entrenar → `jumpBoost`; ordenar/limpiar → `clean`; estudiar/trabajar → `laptopDone`; meditar → `calm`; móvil/redes → `focus`; escribir/planificar → `checklistPencil`; dormir → `yawn`. Los demás eligen del grupo de "hábito completado".

## Rendimiento
- Al abrir la web no se descarga ningún clip: primero va el fotograma estático (~20 KB) y el animado solo si Xeno se ve.
- Cada clip se descarga **una vez** y se reutiliza. Se precargan, con el navegador libre, solo las reacciones probables de cada pantalla (abajo).
- Fuera de pantalla se quita el animado: el navegador deja de decodificar. Tampoco hay reacciones ni gestos.
- Las URL de reproducción se liberan al acabar cada reacción, y no se acumulan reproductores ocultos: un Xeno = una imagen de reposo + como mucho una reacción.
- **Fluidez**: los clips oficiales tienen 9–16 fotogramas (≈9 por segundo). Encima, Xeno flota y respira siempre a 60 fps (`.xeno-alive`, solo `transform`). Cada reacción entra con un fundido y un pequeño rebote (`.xeno-in`, 0,32 s) y sale fundiéndose en 0,22 s. Las grandes celebraciones llevan su "pop".
- **Fotogramas intermedios generados: probado y descartado.** Calcular el movimiento entre fotogramas (flujo óptico) crea "fantasmas" (dos Xeno superpuestos), porque de un fotograma a otro el dibujo cambia demasiado. Eso deformaría su diseño. La fluidez de verdad requiere exportar los GIF con más fotogramas (24 por segundo o más); `scripts/xeno-build.py` los convierte igual.
- Con **reducir movimiento**: solo fotogramas estáticos, sin descargas de clips.
- El Service Worker sube a `v6`, así que se renuevan las cachés.

**Precarga**: Inicio → `habitDone`, `jumpJoy`, `checklistCrown` · Recordatorios → `laptopDone` · Amigos → `highFive` · Retos → `clap`, `jumpSparkle` · cada Xeno, su pose de reposo.

## Ficha de los 72 clips
| Clip | Qué hace Xeno | Tipo | Duración | Fotog. | Reproducción | Prior. | Se activa / dónde sale | Precarga |
|---|---|---|---|---|---|---|---|---|
| `idle` | Rebota alegre en el sitio | reposo | 1.26 s | 9 | bucle (reposo) | 1 | Inicio (día empezado) | — |
| `breathe` | Respira suave con destellos | reposo | 1.44 s | 9 | bucle (reposo) | 1 | Reposo (sin eventos) (0 ms) · Inicio (por defecto) · Perfil · pose de reposo por defecto | — |
| `blink` | Parpadea y guiña | gesto | 1.35 s | 9 | una vez (gesto) | 1 | Gesto ocasional en reposo (22–45 s, nunca si estás tocando la app) (1350 ms) · Gesto de personalidad (Inicio, Perfil) | — |
| `look` | Mira a los lados, curioso | gesto | 1.53 s | 9 | una vez (gesto) | 1 | Gesto ocasional en reposo (22–45 s, nunca si estás tocando la app) (1530 ms) · Gesto de personalidad (Inicio, Perfil, Estadísticas) | — |
| `yawn` | Bosteza | gesto | 1.71 s | 9 | una vez (gesto) | 1 | Gesto por la mañana/noche en Inicio · Hábitos de dormir | — |
| `drowsy` | Se balancea con sueño | reposo | 1.62 s | 9 | bucle (reposo) | 1 | Inicio antes de las 9:00 | — |
| `sleep` | Duerme en un cojín | reposo | 1.98 s | 9 | bucle (reposo) | 1 | Recordatorios sin nada pendiente | — |
| `checklist` | Lista con check y saltito | reposo | 1.26 s | 9 | bucle (reposo) | 1 | Inicio (casi completo) | — |
| `checklistAppear` | Saca su lista y aparece un check | reposo | 1.76 s | 16 | bucle (reposo) | 1 | Hábitos sin hábitos | — |
| `checklistPencil` | Escribe en su lista con lápiz | gesto | 1.76 s | 16 | una vez (gesto) | 1 | Gesto en Hábitos y Recordatorios · Hábitos de escribir/planificar · Tu día: hábitos (día normal) | — |
| `checklistHug` | Abraza su lista feliz | gesto | 1.76 s | 16 | una vez (gesto) | 1 | Gesto en Hábitos | — |
| `checklistCrown` | Completa la lista y se corona (con su llama) | celebración | 1.28 s | 16 | una vez por evento | 3 | Día completo (1 vez por día y dispositivo) (1280 ms) · Ventana de día completo | sí |
| `checkMark` | Marca la lista y salta con un check | reacción | 1.76 s | 16 | una vez por evento | 2 | XP < 25 confirmado por el servidor (hábito sin animación propia) (1760 ms) · Completar un recordatorio (1760 ms) · Tutorial: hábitos | — |
| `showChecklist` | Enseña su lista completada | reposo | 1.56 s | 12 | bucle (reposo) | 1 | Tu día: hábitos | — |
| `writeTasks` | Escribe y marca tareas en el escritorio | reposo | 1.28 s | 16 | bucle (reposo) | 1 | Recordatorios (cabecera) · Gesto en Hábitos | — |
| `plan` | Planifica en su agenda con café | reposo | 1.76 s | 16 | bucle (reposo) | 1 | Hábitos (cabecera) | — |
| `firstHabit` | Marca su primer hábito junto a su llama | reposo | 1.28 s | 16 | bucle (reposo) | 1 | Inicio sin hábitos | — |
| `habitDone` | Salta con un check de hábito completado | reacción | 1.44 s | 12 | una vez por evento | 2 | XP < 25 confirmado por el servidor (hábito sin animación propia) (1440 ms) · Hábito completado con animación propia por su nombre (agua, leer, correr…) (1440 ms) | sí |
| `clap` | Aplaude con destellos | reacción | 1.32 s | 12 | una vez por evento | 2 | XP < 25 confirmado por el servidor (hábito sin animación propia) (1320 ms) · Aportación confirmada de tu compañero/a (1320 ms) | sí |
| `thumbsUp` | Pulgar arriba | reacción | 1.44 s | 12 | una vez por evento | 2 | XP < 25 confirmado por el servidor (hábito sin animación propia) (1440 ms) · Completar un recordatorio (1440 ms) · Tu día: cierre normal | — |
| `water` | Bebe agua | reacción | 1.56 s | 12 | una vez por evento | 1 | Hábitos de agua | — |
| `jump` | Salto de alegría | reposo | 0.90 s | 9 | bucle (reposo) | 1 | Inicio (día completo sin racha) · Aviso de día completo | — |
| `runAcross` | Corre de lado a lado | reacción | 0.90 s | 9 | una vez por evento | 1 | Hábitos de correr/caminar/pasos | — |
| `read` | Lee y tiene una idea | reposo | 1.53 s | 9 | bucle (reposo) | 1 | Tu día: saludo · Aviso de Tu día · Historial de días | — |
| `readCalm` | Lectura tranquila | reposo | 1.68 s | 12 | bucle (reposo) | 1 | Inicio en día libre | — |
| `readLearn` | Lee, entiende y check | reposo | 1.76 s | 16 | bucle (reposo) | 1 | Estadísticas (cabecera) · Tutorial: perfil · Hábitos de leer | — |
| `readFlame` | Lee junto a su llama y tiene una idea | gesto | 1.28 s | 16 | una vez (gesto) | 1 | Gesto en Estadísticas | — |
| `laptop` | Trabaja con el portátil | gesto | 1.76 s | 16 | una vez (gesto) | 1 | Gesto en Recordatorios | — |
| `laptopDone` | Termina una tarea en el portátil | reacción | 1.76 s | 16 | una vez por evento | 2 | Completar un recordatorio (1760 ms) · Hábitos de estudiar/trabajar | sí |
| `focus` | Aparta el móvil y se concentra | reacción | 1.28 s | 16 | una vez por evento | 1 | Hábitos de dejar el móvil | — |
| `clean` | Limpia y ordena | reacción | 1.28 s | 16 | una vez por evento | 1 | Hábitos de ordenar/limpiar | — |
| `calm` | Medita flotando | reacción | 1.62 s | 9 | una vez por evento | 2 | Cierre de un día flojo en "Tu día" (ánimo, nunca castigo) (1620 ms) | — |
| `magic` | Gira con una gema de energía | reposo | 1.08 s | 9 | bucle (reposo) | 1 | Tu día: XP cuando subiste de nivel | — |
| `coin` | Recoge una moneda y la guarda | reacción | 1.76 s | 16 | una vez por evento | 3 | XP ≥ 25 de golpe (1760 ms) · Logro común nuevo (1760 ms) · Tu día: XP sin subir de nivel | — |
| `levelUp` | Insignia de nivel +1 | celebración | 1.76 s | 16 | una vez por evento | 4 | Subida de nivel (1 vez por nivel y dispositivo) (1760 ms) · Ventana de nivel · Tutorial: XP y niveles | — |
| `jumpJoy` | Salto de alegría | reacción | 1.76 s | 16 | una vez por evento | 2 | XP < 25 confirmado por el servidor (hábito sin animación propia) (1760 ms) · Ventana de reto completado (reposo) | sí |
| `jumpLand` | Salta y aterriza | reacción | 1.76 s | 16 | una vez por evento | 2 | XP < 25 confirmado por el servidor (hábito sin animación propia) (1760 ms) | — |
| `jumpSparkle` | Salto con destellos | reacción | 1.76 s | 16 | una vez por evento | 3 | XP ≥ 25 de golpe (1760 ms) · Tu aportación hace pasar el reto del 25/50/75 % (1760 ms) | sí |
| `jumpStars` | Salto con estrellas | reacción | 0.99 s | 9 | una vez por evento | 3 | XP ≥ 25 de golpe (990 ms) · Tu aportación hace pasar el reto del 25/50/75 % (990 ms) · Tu día: cierre de un buen día | — |
| `jumpWink` | Salto con guiño | reacción | 1.76 s | 16 | una vez por evento | 2 | Aportación confirmada de tu compañero/a (1760 ms) · Gesto en Amigos | — |
| `jumpBoost` | Coge impulso y salta | reacción | 1.76 s | 16 | una vez por evento | 2 | XP ≥ 25 de golpe (1760 ms) · Hábitos de gimnasio/ejercicio | — |
| `jumpShadow` | Salto con sombra | gesto | 1.76 s | 16 | una vez (gesto) | 1 | Gesto en Inicio | — |
| `flameDance` | Gira y baila con su llama | reposo | 1.28 s | 16 | bucle (reposo) | 1 | Inicio (día completo con racha) · Tutorial: rachas | — |
| `flameMagic` | Celebra con su llama mágica | gesto | 1.76 s | 16 | una vez (gesto) | 1 | Gesto en Inicio con racha | — |
| `flameStar` | Su llama se convierte en estrella | reposo | 1.76 s | 16 | bucle (reposo) | 1 | Tu día: nuevo récord de racha | — |
| `flameRecover` | Recupera una llama débil | reacción | 1.76 s | 16 | una vez por evento | 2 | Cierre de un día flojo en "Tu día" (ánimo, nunca castigo) (1760 ms) · Tu día: día flojo (ánimo) · Tu día: sin racha | — |
| `flameDiscover` | Descubre y aviva su llama | gesto | 1.28 s | 16 | una vez (gesto) | 1 | Gesto en Inicio con racha | — |
| `flameHug` | Abraza su llama | reposo | 1.76 s | 16 | bucle (reposo) | 1 | Tu día: racha · Gesto en Inicio con racha | — |
| `flameDefend` | Defiende y acaricia su llama | gesto | 1.28 s | 16 | una vez (gesto) | 1 | Gesto en Inicio con racha | — |
| `flameRun` | Corre protegiendo su llama | gesto | 1.76 s | 16 | una vez (gesto) | 1 | Gesto en Inicio con racha | — |
| `flameHide` | Se esconde tras su llama y ríe | gesto | 1.28 s | 16 | una vez (gesto) | 1 | Gesto en Inicio con racha | — |
| `flamePeek` | Juega al escondite con su llama | gesto | 1.76 s | 16 | una vez (gesto) | 1 | Gesto en Inicio con racha | — |
| `flameTracks` | Investiga huellas con su llama | gesto | 1.76 s | 16 | una vez (gesto) | 1 | Gesto en Estadísticas | — |
| `flameSpark` | Persigue una chispa dorada | gesto | 1.76 s | 16 | una vez (gesto) | 1 | Gesto en Inicio con racha | — |
| `flameShield` | Protege la hoguera con un escudo | reposo | 1.76 s | 16 | bucle (reposo) | 1 | Inicio: racha en peligro por la noche | — |
| `flameWind` | Protege la hoguera del viento | gesto | 1.76 s | 16 | una vez (gesto) | 1 | Gesto con racha en peligro | — |
| `flameWindHug` | Protege su llama del viento y la abraza | gesto | 1.28 s | 16 | una vez (gesto) | 1 | Gesto con racha en peligro | — |
| `wave` | Saluda con la mano | reposo | 1.08 s | 9 | bucle (reposo) | 2 | Entrar en la app (1 vez por sesión) y empezar "Tu día" (2160 ms) · Login · Amigos (cabecera y sin amigos) · Tutorial: bienvenida · Gesto en Perfil | — |
| `highFive` | Dos Xeno chocan las manos y levantan la bandera | celebración | 1.28 s | 16 | una vez por evento | 4 | Aceptas una solicitud de amistad (1280 ms) · Reto en equipo completado (servidor) (2560 ms) · Ventana de reto completado · Tu día: reto completado · Tutorial: amigos y retos | sí |
| `challenge` | Se enfrenta a un reto (sombra) y lo supera | reposo | 1.76 s | 16 | bucle (reposo) | 3 | Aceptas un reto en equipo (1760 ms) · Retos en equipo (cabecera y vacío) · Tu día: retos en marcha | — |
| `cheer` | Alegría y ánimo | reacción | 1.44 s | 12 | una vez por evento | 2 | Cierre de un día flojo en "Tu día" (ánimo, nunca castigo) (1440 ms) · Login tras registrarse · Gesto en Amigos | — |
| `surprise` | Se sorprende con un cristal | reposo | 1.76 s | 16 | bucle (reposo) | 1 | Retos: tienes una invitación | — |
| `wonder` | Asombro ante un cristal (con su llama) | gesto | 1.76 s | 16 | una vez (gesto) | 1 | Gesto en Logros | — |
| `wonderHead` | Asombro con la llama en la cabeza | gesto | 1.76 s | 16 | una vez (gesto) | 1 | Gesto en Logros | — |
| `curious` | Curiosea detrás de una roca | reposo | 1.76 s | 16 | bucle (reposo) | 1 | Estadísticas vacías | — |
| `clumsy` | Se cae y se levanta (¡ups!) | reposo | 1.76 s | 16 | bucle (reposo) | 2 | Error de conexión al cargar (1760 ms) · Error de carga · Pantalla de error | — |
| `trophy` | Levanta un trofeo dorado | celebración | 1.17 s | 9 | una vez por evento | 3 | Día completo (1 vez por día y dispositivo) (1170 ms) · Insignia especial (ventana) (1170 ms) · Retos relámpago (Inicio) · Ventana de logro especial (reposo) | — |
| `trophyGet` | Recibe un trofeo de un salto | reposo | 1.76 s | 16 | bucle (reposo) | 3 | Insignia especial (ventana) (1760 ms) · Logros (tarjeta de resumen) | — |
| `chestStar` | Abre un cofre con estrella | reacción | 1.76 s | 16 | una vez por evento | 3 | Logro común nuevo (1760 ms) · Logros sin ninguno todavía · Tutorial: logros | — |
| `chestGem` | Abre un cofre y saca una gema | celebración | 1.76 s | 16 | una vez por evento | 3 | Logro especial o épico nuevo (1760 ms) | — |
| `chestLegend` | Abre un cofre legendario | celebración | 1.76 s | 16 | una vez por evento | 4 | Logro legendario nuevo (1760 ms) · Ventana de logro legendario | — |
| `crown` | Coronación con confeti | celebración | 1.76 s | 16 | una vez por evento | 4 | Nivel importante: múltiplo de 5 (1760 ms) · Ventana de nivel importante (5, 10, 15…) · Tu día: cierre de un gran día · Tutorial: final | — |

## Catálogo de las 40 animaciones pedidas
36 listas, 2 con alternativa, 2 preparadas (la app no tiene ese evento), 0 pendientes.

| # | Animación pedida | Estado | Clips | Cuándo |
|---|---|---|---|---|
| 1 | Idle normal | lista | `breathe`, `idle` | Reposo en todas las pantallas |
| 2 | Parpadeo | lista | `blink` | Gesto de personalidad |
| 3 | Mirada curiosa | lista | `look` | Gesto de personalidad |
| 4 | Estiramiento | alternativa | `yawn` | No hay clip de estirarse: bostezo (mañana/noche) |
| 5 | Dormido | lista | `sleep`, `drowsy` | Recordatorios vacíos; Inicio de madrugada |
| 6 | Hábito completado | lista | `habitDone`, `thumbsUp`, `jumpJoy`, `clap`, `checkMark`, `jumpLand` | XP confirmado por marcar un hábito |
| 7 | Varios hábitos completados | lista | `checklist` | Reposo de Inicio cuando llevas el 70 % |
| 8 | Todos los hábitos completados | lista | `checklistCrown`, `trophy` | Día completo |
| 9 | Crear primer hábito | lista | `firstHabit`, `checklistAppear` | Inicio/Hábitos sin hábitos |
| 10 | Crear nuevo hábito | lista | `plan` | Cabecera de Hábitos |
| 11 | Objetivo importante | lista | `checklistCrown` | Día completo |
| 12 | Ánimo tras día difícil | lista | `flameRecover`, `cheer`, `calm` | Tu día flojo; Inicio cuando se acaba el día |
| 13 | Ganar XP | lista | `habitDone`, `jumpJoy`, `thumbsUp` | XP < 25 |
| 14 | Ganar mucho XP | lista | `jumpStars`, `jumpBoost`, `jumpSparkle`, `coin` | XP ≥ 25 |
| 15 | Subir de nivel | lista | `levelUp` | Nivel nuevo (servidor) |
| 16 | Nivel importante | lista | `crown` | Nivel múltiplo de 5 |
| 17 | Conseguir una recompensa | lista | `chestStar`, `coin` | Logro común |
| 18 | Recompensa especial | lista | `chestGem`, `chestLegend` | Logro especial/épico/legendario |
| 19 | Iniciar una racha | lista | `flameDiscover` | Gesto en Inicio con racha |
| 20 | Mantener una racha | lista | `flameHug`, `flameDance` | Inicio con racha; Tu día |
| 21 | Hito de racha | lista | `flameStar` | Tu día con nuevo récord |
| 22 | Racha compartida | preparada | `highFive` | La app no tiene evento de racha compartida |
| 23 | Gran récord de constancia | lista | `flameStar` | Tu día con nuevo récord |
| 24 | Solicitud de amistad recibida | preparada | `surprise` | Solo se sabe consultando datos: no se anima por consultas |
| 25 | Nueva amistad confirmada | lista | `highFive` | Aceptas una solicitud |
| 26 | Invitación a un reto | lista | `surprise` | Pose de Retos mientras tienes una invitación |
| 27 | Progreso en reto conjunto | lista | `clap`, `jumpWink`, `jumpSparkle`, `jumpStars` | Aportación del compañero/a; pasar del 25/50/75 % |
| 28 | Reto cooperativo completado | lista | `highFive` | Reto completado (servidor) |
| 29 | Muy feliz | lista | `jumpStars`, `cheer` | Mucho XP; registro |
| 30 | Sorprendido | lista | `surprise`, `wonder` | Invitación a reto; gesto en Logros |
| 31 | Confundido | alternativa | `clumsy` | No hay "confundido": se usa el tropiezo en errores |
| 32 | Motivador | lista | `cheer`, `thumbsUp` | Registro; cierre de Tu día |
| 33 | Cansado | lista | `drowsy`, `yawn` | Inicio de madrugada |
| 34 | Curioso | lista | `curious`, `look`, `readLearn` | Estadísticas |
| 35 | Cariñoso | lista | `flameHug`, `checklistHug` | Gestos y Tu día |
| 36 | Bienvenida | lista | `wave` | Entrar (1 vez por sesión), login |
| 37 | Onboarding | lista | `wave`, `checklist`, `levelUp`, `flameDance`, `highFive`, `trophyGet`, `readLearn`, `crown` | Un clip distinto por paso |
| 38 | Resumen diario | lista | `read`, `showChecklist`, `coin`, `flameHug`, `highFive`, `crown` | Un clip por escena de Tu día |
| 39 | Logro especial | lista | `trophyGet`, `chestGem`, `chestLegend` | Ventana de logro |
| 40 | Gran celebración | lista | `crown`, `highFive` | Nivel importante; reto completado |

## Añadir una animación nueva
1. Pon el GIF oficial en la carpeta del zip y añade una línea a `CLIPS` en `scripts/xeno-build.py`.
2. `python3 scripts/xeno-build.py <carpeta>`: genera el WebP, el estático y `xenoClipData.ts`.
3. Añade su ficha en `USES` (`xenoAnimations.ts`) y úsalo en un estado (`mascotStates.ts`), como pose de una pantalla o en los gestos de un `LiveMascot`.
No hay que tocar ningún componente.

## Pruebas
Probado aquí:
- 530 comprobaciones de reglas: archivos, duraciones, registro, variedad, clips por hábito, prioridades, hitos del reto, "Tu día", Inicio y catálogo. También las reglas de celebraciones (nivel y día sin repetir).
- Controlador en **Chrome real** con los clips:
  - reposo, y la reacción con la duración exacta;
  - desmarcar no reacciona, el nivel no se interrumpe y el nivel repetido se ignora;
  - el Xeno de retos solo escucha retos, y fuera de pantalla Xeno está quieto;
  - los gestos salen solo sin interacción, y las URL se liberan.
- Capturas en móvil (390 px), en claro y oscuro: Inicio, cabeceras, retos, logros, error, estados vacíos, celebraciones y todas las escenas de "Tu día" (día bueno y flojo).
- Typecheck aproximado.

No probado aquí (sin red para `npm ci`):
- `npm ci`, `npm run typecheck` y `npm run build` reales.
- Un móvil real.
- Cuentas de prueba contra Supabase (no se ha tocado la base de datos).
