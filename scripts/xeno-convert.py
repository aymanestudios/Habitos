#!/usr/bin/env python3
"""Convierte un GIF oficial de Xeno al formato de la app (sin pérdida, con transparencia).

Uso:  python3 scripts/xeno-convert.py ruta/al/gif.gif nombre
      -> public/xeno/xeno-<nombre>.webp (animado) y public/xeno/xeno-<nombre>-still.webp (primer fotograma)

Necesita Pillow (pip install pillow). Recorta TODOS los clips con el mismo marco (BOX) para que Xeno
mida siempre lo mismo; los GIF tienen que venir en el lienzo oficial de 418 px de ancho.
Imprime la duración total, que hay que copiar en src/features/mascot/xenoClips.ts.
"""
import sys
from PIL import Image, ImageSequence

BOX = (25, 12, 407, 418)  # mismo encuadre que el resto de clips (382×406)

def main():
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(1)
    src, name = sys.argv[1], sys.argv[2]
    gif = Image.open(src)
    if gif.size[0] != 418:
        print(f'Aviso: el lienzo mide {gif.size}, los oficiales miden 418 de ancho. Revisa el encuadre.')
    frames, durations = [], []
    for frame in ImageSequence.Iterator(gif):
        frames.append(frame.convert('RGBA').crop(BOX))
        durations.append(frame.info.get('duration', 100))
    out = f'public/xeno/xeno-{name}.webp'
    frames[0].save(out, save_all=True, append_images=frames[1:], duration=durations, loop=0, lossless=True, method=6)
    frames[0].save(f'public/xeno/xeno-{name}-still.webp', lossless=True, method=6)
    print(f'{out}: {len(frames)} fotogramas, ms: {sum(durations)}')

if __name__ == '__main__':
    main()
