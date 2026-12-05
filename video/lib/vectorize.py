# Uso: python3 lib/vectorize.py src/<tema> [nome1 nome2 nome3 nome4]   (lê src/<tema>/img/c.png: folha 2×2 de desenhos a tinta)
# Gera img/<nome>.png (tinta sobre transparente) e drawings.js (traços para a animação).
import json, subprocess, sys, os, numpy as np
from PIL import Image
D = sys.argv[1]; os.chdir(D)
src = Image.open('img/c.png').convert('L')
a = np.array(src)
W, H = src.size
nomes = sys.argv[2:6] if len(sys.argv) >= 6 else ['quarto', 'fita', 'rolo', 'telemovel']  # ordem: sup-esq, sup-dir, inf-esq, inf-dir
quads = dict(zip(nomes, [(0, 0, W//2, H//2), (W//2, 0, W, H//2), (0, H//2, W//2, H), (W//2, H//2, W, H)]))
out = {}
for name, (x0, y0, x1, y1) in quads.items():
    q = a[y0:y1, x0:x1]
    ys, xs = np.where(q < 140)
    bx0, by0, bx1, by1 = max(xs.min()-6, 0), max(ys.min()-6, 0), min(xs.max()+6, q.shape[1]), min(ys.max()+6, q.shape[0])
    crop = src.crop((x0+bx0, y0+by0, x0+bx1, y0+by1))
    S = 3
    big = crop.resize((crop.width*S, crop.height*S), Image.LANCZOS)
    bw = big.point(lambda v: 0 if v < 150 else 255).convert('1')
    bw.save(f'img/{name}.pbm')
    # versão raster final (tinta preta sobre transparente)
    arr = np.array(big).astype(np.float32)
    alpha = np.clip((235 - arr) / (235 - 60), 0, 1)
    rgba = np.zeros((big.height, big.width, 4), np.uint8); rgba[..., 3] = (alpha*255).astype(np.uint8); rgba[..., :3] = 20
    Image.fromarray(rgba, 'RGBA').save(f'img/{name}.png')
    subprocess.run(['potrace', '-b', 'geojson', '-t', '6', '-a', '1.0', '-O', '0.5', '-o', f'img/{name}.json', f'img/{name}.pbm'], check=True)
    gj = json.load(open(f'img/{name}.json'))
    rings = []
    for f in gj['features']:
        g = f['geometry']
        polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
        for poly in polys:
            for ring in poly:
                pts = [(round(x, 1), round(big.height - y, 1)) for x, y in ring]  # geojson y para cima
                if len(pts) > 3: rings.append(pts)
    # ordem "de desenho": vizinho mais próximo a partir do canto superior esquerdo
    left = rings[:]; order = []; cur = (0, 0)
    while left:
        i = min(range(len(left)), key=lambda k: (left[k][0][0]-cur[0])**2 + (left[k][0][1]-cur[1])**2)
        r = left.pop(i); order.append(r); cur = r[-1]
    paths = ['M' + 'L'.join(f'{x} {y}' for x, y in r) + 'Z' for r in order]
    lens = [sum(((r[j+1][0]-r[j][0])**2 + (r[j+1][1]-r[j][1])**2) ** .5 for j in range(len(r)-1)) for r in order]
    out[name] = {'w': big.width, 'h': big.height, 'paths': paths, 'lens': [round(l, 1) for l in lens]}
    print(name, big.size, len(paths), 'rings', round(sum(lens)), 'len')
open('drawings.js', 'w').write('window.DRAWINGS=' + json.dumps(out) + ';')
import os; print(os.path.getsize('drawings.js')//1024, 'KB')
