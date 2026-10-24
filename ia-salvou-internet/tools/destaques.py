# Highlight boxes on the real article prints: OCR word boxes (tools/ocr.ps1) -> phrase -> one rect per text line.
#   python -I tools/destaques.py  -> assets/prints/destaques.json  {print: {id: {rects:[[x,y,w,h] normalized], words:n}}}
# The phrases are what Pedro's narration points at; film.js decides WHEN each one sweeps in.
import json, os, re, unicodedata
from PIL import Image

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(R, 'assets', 'prints')
WANT = {
    '05_cnn_titulo_pt': {'sites': 'Sites da internet são desativados globalmente'},
    '01_forbes_completo_pt': {'maiores': 'uma das maiores vulnerabilidades da web de todos os tempos',
                              'graves': 'vulnerabilidades mais graves já descobertas no PHP'},
    '10_bbc_whitehouse_pt': {'autoridade': 'autoridade de segurança cibernética',
                             'ncsc': 'Centro Nacional de Segurança Cibernética (NCSC) do Reino Unido',
                             'sem': 'a dimensão disso é sem precedentes'},
    '08_reuters_trecho_pt': {'70': 'quase 70% de todos os sites'},
    '03_guardian_trecho_pt': {'nsa': 'Agência de Segurança Nacional dos EUA',
                              'caminho': 'fornecer um caminho direto para o sistema de arquivos ou banco de dados do servidor'},
    '09_aljazeera_trecho_pt': {'raro': 'raro alerta público',
                               'caso': 'caso não pudessem ser atualizados imediatamente',
                               'retirada': 'recomendou a retirada de sites do ar caso não pudessem ser atualizados imediatamente'},
    '06_fortune_yahoo_trecho_pt': {'14': 'estava presente no PHP há 14 anos'},
    '04_wiz_trecho_pt': {'atlas': 'Wiz Atlas', 'modelos': 'Gemini 4 Argon e o GPT-5.6 Sol', 'longo': 'ao longo desta pesquisa'},
    '07_fortune_manchete_pt': {'onda': 'onda crescente de ataques cibernéticos'},
}
norm = lambda s: re.sub(r'[^a-z0-9%]', '', unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().lower())
out = {}
for name, phrases in WANT.items():
    ws = json.load(open(os.path.join(P, name + '.json'), encoding='utf-8-sig'))
    ws = [w for w in ws if norm(w['w'])]
    iw, ih = Image.open(os.path.join(P, name + '.jpg')).size
    out[name] = {'w': iw, 'h': ih}
    for k, ph in phrases.items():
        q = [norm(x) for x in ph.split() if norm(x)]
        hit = next((i for i in range(len(ws)) if all(i + j < len(ws) and norm(ws[i + j]['w']) == q[j] for j in range(len(q)))), None)
        if hit is None: raise SystemExit(f'{name}: not found: {ph}')
        sel = ws[hit:hit + len(q)]
        rects = []
        for w in sel:   # same line = vertical overlap with the last rect
            if rects and abs((w['y'] + w['height'] / 2) - (rects[-1][1] + rects[-1][3] / 2)) < rects[-1][3] * .6:
                r = rects[-1]; x1 = max(r[0] + r[2], w['x'] + w['width']); y0 = min(r[1], w['y']); y1 = max(r[1] + r[3], w['y'] + w['height'])
                rects[-1] = [r[0], y0, x1 - r[0], y1 - y0]
            else:
                rects.append([w['x'], w['y'], w['width'], w['height']])
        out[name][k] = {'rects': [[round(r[0] / iw, 4), round(r[1] / ih, 4), round(r[2] / iw, 4), round(r[3] / ih, 4)] for r in rects]}
        print(f'{name:28s} {k:10s} {len(rects)} line(s)')
json.dump(out, open(os.path.join(P, 'destaques.json'), 'w', encoding='utf8'), indent=1)
