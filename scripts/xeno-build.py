#!/usr/bin/env python3
"""Genera la biblioteca de animaciones de Xeno a partir de los GIF oficiales.

Uso:  python3 scripts/xeno-build.py <carpeta_con_los_gif_oficiales>
      (la carpeta del zip "Xeno_Animaciones_ProgressAndGo", con subcarpetas 01_reposo, 02_habitos…)

Para cada clip de CLIPS:
  - public/xeno/<id>.webp        animado, SIN PÉRDIDA (mismos píxeles, colores y tiempos), recortado a su contenido
  - public/xeno/<id>-still.webp  primer fotograma (carga instantánea, fuera de pantalla, "reducir movimiento")
  - src/features/mascot/xenoClipData.ts  (generado) duración y COLOCACIÓN de cada clip

Los GIF vienen dibujados a 3 escalas (lienzo 418, lienzo ~315 y lienzo alto ~271×482). NO se reescalan los
archivos (perderían calidad): se guarda para cada uno cuánto hay que escalarlo y dónde anclarlo, y el
navegador lo coloca en una caja común. Así Xeno mide lo mismo en todos los clips y apoya los pies en el
mismo sitio. Para añadir uno nuevo: añade una línea a CLIPS y vuelve a ejecutar.
Necesita Pillow y numpy.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageSequence

# id: (ruta dentro de la carpeta oficial, descripción de lo que se ve)
CLIPS = {
    # 01 Reposo
    'idle': ('01_reposo/xeno_rebote_original.gif', 'Rebota alegre en el sitio'),
    'breathe': ('01_reposo/xeno_respiracion_suave.gif', 'Respira suave con destellos'),
    'blink': ('01_reposo/xeno_parpadeo.gif', 'Parpadea y guiña'),
    'look': ('01_reposo/xeno_mirar_alrededor.gif', 'Mira a los lados, curioso'),
    'yawn': ('01_reposo/xeno_bostezo.gif', 'Bosteza'),
    'drowsy': ('01_reposo/xeno_balanceo_somnoliento.gif', 'Se balancea con sueño'),
    'sleep': ('01_reposo/xeno_dormir_en_cojin.gif', 'Duerme en un cojín'),
    # 02 Hábitos
    'checklist': ('02_habitos/xeno_checklist_celebracion.gif', 'Lista con check y saltito'),
    'checklistAppear': ('02_habitos/xeno_checklist_aparece.gif', 'Saca su lista y aparece un check'),
    'checklistPencil': ('02_habitos/xeno_checklist_con_lapiz.gif', 'Escribe en su lista con lápiz'),
    'checklistHug': ('02_habitos/xeno_abrazar_checklist.gif', 'Abraza su lista feliz'),
    'checklistCrown': ('02_habitos/xeno_completar_checklist_con_corona.gif', 'Completa la lista y se corona (con su llama)'),
    'checkMark': ('02_habitos/xeno_marcar_checklist.gif', 'Marca la lista y salta con un check'),
    'showChecklist': ('02_habitos/xeno_mostrar_checklist_completado.gif', 'Enseña su lista completada'),
    'writeTasks': ('02_habitos/xeno_escribir_y_marcar_tareas.gif', 'Escribe y marca tareas en el escritorio'),
    'plan': ('02_habitos/xeno_planificar_habitos_en_agenda.gif', 'Planifica en su agenda con café'),
    'firstHabit': ('02_habitos/xeno_marcar_primer_habito_con_llama.gif', 'Marca su primer hábito junto a su llama'),
    'habitDone': ('02_habitos/xeno_habito_completado.gif', 'Salta con un check de hábito completado'),
    'clap': ('02_habitos/xeno_aplaudir_con_destellos.gif', 'Aplaude con destellos'),
    'thumbsUp': ('02_habitos/xeno_pulgar_arriba.gif', 'Pulgar arriba'),
    'water': ('02_habitos/xeno_beber_agua.gif', 'Bebe agua'),
    'jump': ('02_habitos/xeno_correr.gif', 'Salto de alegría'),
    'runAcross': ('02_habitos/xeno_correr_variante.gif', 'Corre de lado a lado'),
    'read': ('02_habitos/xeno_lectura_idea_brillante.gif', 'Lee y tiene una idea'),
    'readCalm': ('02_habitos/xeno_lectura_tranquila.gif', 'Lectura tranquila'),
    'readLearn': ('02_habitos/xeno_leer_y_comprender.gif', 'Lee, entiende y check'),
    'readFlame': ('02_habitos/xeno_leer_con_llama_e_idea.gif', 'Lee junto a su llama y tiene una idea'),
    'laptop': ('02_habitos/xeno_trabajar_portatil.gif', 'Trabaja con el portátil'),
    'laptopDone': ('02_habitos/xeno_portatil_tarea_completada.gif', 'Termina una tarea en el portátil'),
    'focus': ('02_habitos/xeno_evitar_distracciones.gif', 'Aparta el móvil y se concentra'),
    'clean': ('02_habitos/xeno_limpiar_y_ordenar.gif', 'Limpia y ordena'),
    'calm': ('02_habitos/xeno_meditacion_flotando.gif', 'Medita flotando'),
    # 03 XP y niveles
    'magic': ('03_experiencia_y_niveles/xeno_energia_con_gema.gif', 'Gira con una gema de energía'),
    'coin': ('03_experiencia_y_niveles/xeno_recoger_moneda_y_guardarla.gif', 'Recoge una moneda y la guarda'),
    'levelUp': ('03_experiencia_y_niveles/xeno_subir_nivel_insignia_mas_uno.gif', 'Insignia de nivel +1'),
    'jumpJoy': ('03_experiencia_y_niveles/xeno_salto_alegria.gif', 'Salto de alegría'),
    'jumpLand': ('03_experiencia_y_niveles/xeno_salto_aterrizaje.gif', 'Salta y aterriza'),
    'jumpSparkle': ('03_experiencia_y_niveles/xeno_salto_con_destellos.gif', 'Salto con destellos'),
    'jumpStars': ('03_experiencia_y_niveles/xeno_salto_con_estrellas.gif', 'Salto con estrellas'),
    'jumpWink': ('03_experiencia_y_niveles/xeno_salto_con_guino.gif', 'Salto con guiño'),
    'jumpBoost': ('03_experiencia_y_niveles/xeno_salto_con_impulso.gif', 'Coge impulso y salta'),
    'jumpShadow': ('03_experiencia_y_niveles/xeno_salto_con_sombra.gif', 'Salto con sombra'),
    # 04 Rachas (la llama)
    'flameDance': ('04_rachas/xeno_girar_y_bailar_con_llama.gif', 'Gira y baila con su llama'),
    'flameMagic': ('04_rachas/xeno_celebrar_con_llama_magica.gif', 'Celebra con su llama mágica'),
    'flameStar': ('04_rachas/xeno_llama_en_cabeza_se_convierte_en_estrella.gif', 'Su llama se convierte en estrella'),
    'flameRecover': ('04_rachas/xeno_recuperar_llama_debil.gif', 'Recupera una llama débil'),
    'flameDiscover': ('04_rachas/xeno_descubrir_y_avivar_llama.gif', 'Descubre y aviva su llama'),
    'flameHug': ('04_rachas/xeno_esconder_y_abrazar_llama.gif', 'Abraza su llama'),
    'flameDefend': ('04_rachas/xeno_defender_y_acariciar_llama.gif', 'Defiende y acaricia su llama'),
    'flameRun': ('04_rachas/xeno_correr_protegiendo_llama.gif', 'Corre protegiendo su llama'),
    'flameHide': ('04_rachas/xeno_esconderse_detras_de_llama_y_reir.gif', 'Se esconde tras su llama y ríe'),
    'flamePeek': ('04_rachas/xeno_jugar_al_escondite_con_llama.gif', 'Juega al escondite con su llama'),
    'flameTracks': ('04_rachas/xeno_investigar_huellas_con_llama.gif', 'Investiga huellas con su llama'),
    'flameSpark': ('04_rachas/xeno_perseguir_chispa_dorada.gif', 'Persigue una chispa dorada'),
    'flameShield': ('04_rachas/xeno_proteger_hoguera_con_escudo.gif', 'Protege la hoguera con un escudo'),
    'flameWind': ('04_rachas/xeno_proteger_hoguera_del_viento_variante.gif', 'Protege la hoguera del viento'),
    'flameWindHug': ('04_rachas/xeno_proteger_llama_con_viento_y_abrazo.gif', 'Protege su llama del viento y la abraza'),
    # 05 Amigos y retos
    'wave': ('05_amigos_y_retos/xeno_saludar.gif', 'Saluda con la mano'),
    'highFive': ('05_amigos_y_retos/xeno_chocar_manos_y_levantar_bandera.gif', 'Dos Xeno chocan las manos y levantan la bandera'),
    'challenge': ('05_amigos_y_retos/xeno_reto_con_sombra.gif', 'Se enfrenta a un reto (sombra) y lo supera'),
    # 06 Emociones
    'cheer': ('06_emociones/xeno_alegria_y_animo.gif', 'Alegría y ánimo'),
    'surprise': ('06_emociones/xeno_sorpresa_cristal.gif', 'Se sorprende con un cristal'),
    'wonder': ('06_emociones/xeno_asombro_cristal_con_llama.gif', 'Asombro ante un cristal (con su llama)'),
    'wonderHead': ('06_emociones/xeno_asombro_cristal_con_llama_en_cabeza.gif', 'Asombro con la llama en la cabeza'),
    'curious': ('06_emociones/xeno_curiosidad_detras_de_roca.gif', 'Curiosea detrás de una roca'),
    'clumsy': ('06_emociones/xeno_torpeza_caida_y_recuperacion.gif', 'Se cae y se levanta (¡ups!)'),
    # 07 Eventos especiales
    'trophy': ('07_eventos_especiales/xeno_victoria_trofeo_dorado.gif', 'Levanta un trofeo dorado'),
    'trophyGet': ('07_eventos_especiales/xeno_recibir_trofeo.gif', 'Recibe un trofeo de un salto'),
    'chestStar': ('07_eventos_especiales/xeno_abrir_cofre_estrella.gif', 'Abre un cofre con estrella'),
    'chestGem': ('07_eventos_especiales/xeno_abrir_cofre_y_recibir_gema.gif', 'Abre un cofre y saca una gema'),
    'chestLegend': ('07_eventos_especiales/xeno_abrir_cofre_legendario.gif', 'Abre un cofre legendario'),
    'crown': ('07_eventos_especiales/xeno_coronacion_con_confeti_y_llama.gif', 'Coronación con confeti'),
}
# 08_extras_y_pruebas NO se usa: son mezclas de varias acciones y una lleva fondo opaco.

# Escala de dibujo de cada familia (medida en fotogramas neutros: ancho de branquias / referencia).
REF_GILLS = 222  # familia "315": la referencia (sin reescalar)
FAMILY_SCALE = {'418': 0.66, '315': 1.0, 'tall': 222 / 244, 'wide': 0.9}
# Clips donde Xeno está dibujado algo más pequeño que el resto de su familia (medido por el ancho de branquias)
SCALE_OVERRIDE = {'magic': 0.81, 'jumpStars': 0.8, 'trophy': 0.86}
BOX = 290        # caja común (en píxeles de la familia de referencia): ancho = alto
BASELINE = 12    # margen inferior: los pies quedan a esta distancia del borde

def family(w, h):
    if w == 418: return '418'
    if w >= 700: return 'wide'
    if h >= 470: return 'tall'
    return '315'

def main():
    src = sys.argv[1] if len(sys.argv) > 1 else None
    if not src: print(__doc__); sys.exit(1)
    os.makedirs('public/xeno', exist_ok=True)
    data = {}
    for cid, (rel, label) in CLIPS.items():
        gif = Image.open(os.path.join(src, rel))
        frames = [f.convert('RGBA') for f in ImageSequence.Iterator(gif)]
        durations = [f.info.get('duration', 100) for f in ImageSequence.Iterator(gif)]
        box = None
        for f in frames:
            b = f.getchannel('A').getbbox()
            box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
        crop = [f.crop(box) for f in frames]
        crop[0].save(f'public/xeno/{cid}.webp', save_all=True, append_images=crop[1:], duration=durations, loop=0, lossless=True, method=6)
        crop[0].save(f'public/xeno/{cid}-still.webp', lossless=True, method=6)
        # ancla horizontal: centro del cuerpo de Xeno (píxeles crema del primer fotograma)
        a = np.array(frames[0])
        cream = (a[:, :, 0] > 225) & (a[:, :, 1] > 215) & (a[:, :, 2] > 200) & (a[:, :, 3] > 0)
        xs = np.where(cream)[1]
        anchor_x = (float(np.median(xs)) if len(xs) else (box[0] + box[2]) / 2) - box[0]
        s = SCALE_OVERRIDE.get(cid, FAMILY_SCALE[family(*gif.size)])
        cw, ch = box[2] - box[0], box[3] - box[1]
        width, height = cw * s, ch * s
        left = BOX / 2 - anchor_x * s
        top = BOX - BASELINE - height
        pct = lambda v: round(v / BOX * 100, 2)
        data[cid] = {'label': label, 'file': rel, 'ms': sum(durations), 'frames': len(frames),
                     'w': cw, 'h': ch, 'x': pct(left), 'y': pct(top), 'pw': pct(width), 'ph': pct(height)}
        print(f'{cid:16s} {len(frames):2d} f {sum(durations):5d} ms  {os.path.getsize(f"public/xeno/{cid}.webp")//1024:4d} KB  fam={family(*gif.size)}')
    lines = ['// GENERADO por scripts/xeno-build.py — no editar a mano (vuelve a ejecutar el script).',
             '// Cada clip: duración real, fotogramas, tamaño del archivo y su colocación en la caja común (en %).',
             '', 'export const CLIP_DATA = ' + json.dumps(data, ensure_ascii=False, indent=2) + ' as const', '']
    open('src/features/mascot/xenoClipData.ts', 'w').write('\n'.join(lines))
    total = sum(os.path.getsize(f'public/xeno/{c}.webp') for c in CLIPS) // 1024
    print(f'{len(CLIPS)} clips, {total} KB en total (solo se descargan los que se usan)')

if __name__ == '__main__':
    main()
