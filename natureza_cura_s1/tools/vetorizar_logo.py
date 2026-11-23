# Vetoriza a lótus do cartão (fotos/cartao_natureza.png) em caminhos SVG por camada de cor → logo.js
# python3 -I tools/vetorizar_logo.py fotos/cartao_natureza.png logo.js
import sys, json
import numpy as np, cv2
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
im = np.array(Image.open(src).convert('RGB')).astype(np.int32)
H, W = im.shape[:2]
k = W / 2000.0
y0, y1, x0, x1 = int(160 * k), int(652 * k), int(1150 * k), int(1860 * k)
crop = im[y0:y1, x0:x1]
CORES = {'verde': (157, 205, 90), 'azul': (131, 136, 241), 'roxo': (172, 98, 234), 'branco': (255, 255, 255)}
parts = []
for nome, c in CORES.items():
    dist = {n2: np.sqrt(((crop - np.array(c2)) ** 2).sum(-1)) for n2, c2 in CORES.items()}
    d = dist[nome]
    near = np.min(np.stack([dist[n2] for n2 in CORES if n2 != nome]), 0)
    m = ((d < (16 if nome == 'branco' else 34)) & (d < near)).astype(np.uint8) * 255
    if nome == 'branco':
        # só o branco cercado pela lótus: tira o que encosta na borda do recorte
        n, lab, st, _ = cv2.connectedComponentsWithStats(m)
        keep = np.zeros_like(m)
        for i in range(1, n):
            x, y, w, h, a = st[i]
            if a > 3000 and x > 2 and y > 2 and x + w < m.shape[1] - 2 and y + h < m.shape[0] - 2: keep[lab == i] = 255
        m = keep
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    m = cv2.GaussianBlur(m, (5, 5), 0); m = (m > 127).astype(np.uint8) * 255
    n, lab, st, cen = cv2.connectedComponentsWithStats(m)
    for i in range(1, n):
        if st[i][4] < 1500: continue
        sub = (lab == i).astype(np.uint8) * 255
        cs, hier = cv2.findContours(sub, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
        dstr = ''
        for cnt in cs:
            if cv2.contourArea(cnt) < 200: continue
            ap = cv2.approxPolyDP(cnt, 0.9, True)[:, 0, :]
            dstr += 'M' + 'L'.join(f'{p[0]},{p[1]}' for p in ap) + 'Z'
        x, y, w, h, a = st[i]
        parts.append({'cor': nome, 'd': dstr, 'bbox': [int(x), int(y), int(w), int(h)], 'c': [round(float(cen[i][0]), 1), round(float(cen[i][1]), 1)], 'area': int(a)})
# enquadra pela união
xs = [p['bbox'][0] for p in parts] + [p['bbox'][0] + p['bbox'][2] for p in parts]
ys = [p['bbox'][1] for p in parts] + [p['bbox'][1] + p['bbox'][3] for p in parts]
bx, by, bw, bh = min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)
print('box', bx, by, bw, bh, 'parts', [(p['cor'], p['c'], p['area']) for p in parts])
out = {'x': bx, 'y': by, 'w': bw, 'h': bh, 'parts': parts}
open(dst, 'w').write('// Lótus da Natureza em Cura, vetorizada de fotos/cartao_natureza.png por tools/vetorizar_logo.py\nwindow.LOGO = ' + json.dumps(out) + ';\n')
