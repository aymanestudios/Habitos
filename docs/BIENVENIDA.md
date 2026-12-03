# Bienvenida a Xenow (tutorial y presentación de la nueva marca)

La app se llama ahora **Xenow** ("Xeno" + *now*, ahora). Su eslogan es **"Tu progreso empieza hoy."** y su mascota, **Xeno**.

## Tutorial para cuentas nuevas (10 escenas)
Archivos: `src/features/onboarding/` (`OnboardingTour.tsx`, `TourScenes.tsx`, `onboardingRules.ts`).

Es el mismo tutorial de antes, con el contenido nuevo: misma puerta, misma persistencia y mismo "Ver de nuevo" desde Perfil.

| # | Escena | Xeno (clips oficiales) | Demostración (todo de ejemplo) |
|---|---|---|---|
| 1 | ¡Bienvenido a Xenow! | aparece saludando (`wave`) y se emociona (`cheer`) | logotipo Xenow + eslogan; botón "¡Encantado, Xeno!" |
| 2 | ¡Tu aventura empieza aquí! | planifica en su agenda (`plan`) | hábitos, XP, rachas, logros y amigos |
| 3 | ¡Pequeños pasos, grandes cambios! | escribe en su lista (`checklistPencil`) y salta al marcar (`jumpJoy`) | **casilla interactiva**: se marca, confeti, "+15 XP (de ejemplo)", "¿Ves? ¡Ya estás progresando!" |
| 4 | ¡Tu esfuerzo tiene recompensa! | moneda (`coin`) → subida de nivel (`levelUp`) | barra de XP que se llena y "¡Nivel 4!" con confeti |
| 5 | ¡Mantén viva tu llama! | llama: `flameDiscover` → `flameHug` → `flameDance` → `flameStar` | la **llama real** de la app crece de 1 a 3, 7 y 30 días |
| 6 | ¡Progresar acompañado es mejor! | salto con guiño (`jumpWink`) → chocan las manos (`highFive`) | dos perfiles de ejemplo conectados |
| 7 | ¡Juntos podéis conseguir más! | reto (`challenge`) → dos Xeno chocan las manos (`highFive`) | Tú 8 km + compañero/a 12 km = 20/20 km, confeti |
| 8 | ¡Desbloquea tus logros! | cofre (`chestStar`) → trofeo (`trophyGet`) | se desbloquea una insignia de ejemplo |
| 9 | ¡Cada día tiene su historia! | lee (`read`) y cambia por tarjeta: `showChecklist`, `coin`, `flameHug`, `thumbsUp` | resumen de ejemplo: hábitos, XP, racha y progreso |
| 10 | ¡Tu aventura comienza ahora! | gran celebración: coronación (`crown`) | logotipo + eslogan, rayos y confeti; "¡Empezar mi aventura!" |

- **Navegación**: Siguiente/Atrás, flechas del teclado, deslizar, "Saltar" en cualquier escena y Escape. No hay que esperar a que acaben las animaciones. El foco va al título de cada escena, para lectores de pantalla. Con **reducir movimiento**, todo sale sin animar.
- **Al terminar**: se guarda el tutorial como visto. Si no tienes hábitos, vas a **crear el primero**; si ya tienes, a Inicio. Si lo abres desde Perfil, vuelves donde estabas.
- **Datos**: ninguna demostración crea hábitos, da XP ni toca niveles o Supabase.
- **Rendimiento**: el tutorial se descarga aparte, solo para quien lo ve. Precarga solo los clips de la escena actual y la siguiente, nunca las 72 animaciones. En el tutorial Xeno no lleva el flotado CSS: se mueve con sus propios clips.

**Persistencia (sin cambios)**: `profiles.onboarded_at` (función `finish_onboarding`) + copia en el dispositivo (`pg-onboarded:<id>`). No reaparece al recargar, al cerrar sesión ni en otro dispositivo.

## Presentación de Xenow para quien ya usaba la app (3 escenas)
Archivos: `BrandIntro.tsx`, `brandIntroRules.ts`, `useBrandIntro.ts`.

1. "¡Hola otra vez! Tenemos novedades." (`wave`): Progress&Go ahora se llama Xenow.
2. "¡Yo soy Xeno!" (`cheer` + salto emocionado).
3. "Todo lo que has conseguido sigue aquí." (`flameDance` + celebración, confeti) → "¡Vamos, Xeno!".

- Sale **una vez por cuenta**, solo a quien ya había hecho o saltado el tutorial antiguo. Nunca a la vez que el tutorial, ni mientras se está comprobando el estado.
- Se puede cerrar en cualquier momento ("Saltar", Escape o el último botón). No toca ningún dato ni el estado del tutorial.
- **Dónde se guarda**: en la cuenta, `user_metadata.xenow_intro_seen_at` de Supabase Auth (vale en todos los dispositivos, sin tablas ni migraciones), con copia en el dispositivo (`pg-xenow-intro:<id>`). Si no hay conexión, se reintenta. Guardar ese dato **no cambia** el email, la contraseña ni la sesión.
- Quien termina o salta el tutorial nuevo queda marcado también: no ve la presentación aparte.
