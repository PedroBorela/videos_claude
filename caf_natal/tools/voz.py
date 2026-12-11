"""Gera a narração do CAF frase por frase pelo gateway de TTS (api.vibi.pro, compatível com ElevenLabs).

python -I tools/voz.py            → gera as falas que ainda não existem em assets/voz/
python -I tools/voz.py L3 L8      → refaz só essas
Cada fala vira assets/voz/<id>.mp3 + <id>.srt; o resumo (duração e frases) vai em assets/voz/falas.json.
"""
import json, os, subprocess, sys, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(ROOT, 'assets', 'voz')
API = 'https://api.vibi.pro'
VOZ = 'GDzHdQOi6jjf8zaXhCYD'  # Raquel - Expressive and Energetic (jovem, PT-BR)
MODELO = 'eleven_v3'
SOTAQUE = '[Brazilian Minas Gerais accent]'

FALAS = [
    ('L1', '[excited] Oi! Prazer, eu sou o CAF!'),
    ('L2', '[cheerful] O Centro de Apoio à Família, aqui do bairro São Francisco de Assis, em Manhuaçu. '
           'Comecei como um sonho, lá em dois mil e nove... e olha só até onde a gente chegou, uai!'),
    ('L3', '[excited] Esse ano, minhas crianças e adolescentes aprenderam, jogaram, criaram as próprias regras, '
           'fizeram yoga, música, jiu-jitsu... e se divertiram demais!'),
    ('L4', '[cheerful] E aqui ninguém fica de barriga vazia: tem café da manhã, almoço, café da tarde e jantar, '
           'com a ajuda de parceiros incríveis!'),
    ('L5', '[warm] As mulheres criam, pintam e se cuidam. [playful] E a melhor idade? Yoga, ginástica e muita conversa boa com lanchinho!'),
    ('L6', '[warm] Também cuido da saúde: dentista, pediatra, psicólogo e orientação pra cada família.'),
    ('L7', '[laughs] E festa eu adoro! Bloquinho, Páscoa, arraiá...'),
    ('L8', '[emotional] Esse ano foi de sonho realizado. E eu só cheguei até aqui por causa de vocês. Gratidão, de coração!'),
    ('L9', '[joyful] Feliz Natal e um dois mil e vinte e sete cheio de novos sonhos! [softly] Com carinho... CAF.'),
    ('L10', '[proud] CAF, Centro de Apoio à Família! [warm] Acolher, cuidar, fortalecer vínculos e construir oportunidades!'),
]

# Corta o fim de uma fala já gerada (s): o "CAF." do fim de L9 sai, porque L10 começa dizendo "CAF".
CORTES = {'L9': 5.0}


def cortar(fid, fim):
    mp3 = os.path.join(DIR, f'{fid}.mp3')
    if duracao(mp3) <= fim + 0.01:
        return
    tmp = mp3 + '.tmp.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-t', str(fim), '-af', f'afade=t=out:st={fim - 0.06}:d=0.06',
                    '-b:a', '192k', tmp], check=True)
    os.replace(tmp, mp3)


def req(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(API + path, data=data, method=method, headers={'content-type': 'application/json', 'user-agent': 'curl/8.5.0'})
    with urllib.request.urlopen(r, timeout=120) as f:
        return f.read()


def baixar(url, dest):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'user-agent': 'curl/8.5.0'}), timeout=120) as f, open(dest, 'wb') as o:
        o.write(f.read())


def srt(path):
    blocos, out = open(path, encoding='utf8').read().strip().split('\n\n'), []
    ts = lambda s: (lambda h, m, x: int(h) * 3600 + int(m) * 60 + float(x.replace(',', '.')))(*s.split(':'))
    for b in blocos:
        ls = b.strip().split('\n')
        if len(ls) >= 3:
            a, z = ls[1].split(' --> ')
            out.append({'a': round(ts(a), 3), 'z': round(ts(z), 3), 'texto': ' '.join(ls[2:])})
    return out


def gerar(fid, texto):
    r = json.loads(req('POST', f'/v1/text-to-speech/{VOZ}?output_format=mp3_44100_192',
                       {'text': f'{SOTAQUE}{texto}', 'model_id': MODELO, 'language_code': 'pt', 'export_transcript': True}))
    for _ in range(90):
        h = json.loads(req('GET', f"/v1/history/{r['id']}"))
        if h['status'] == 'completed':
            break
        if h['status'] in ('failed', 'error'):
            raise RuntimeError(f'{fid}: {h.get("error")} {h.get("detail_error")}')
        time.sleep(2)
    baixar(h['result']['audio_url'], os.path.join(DIR, f'{fid}.mp3'))
    baixar(h['result']['srt_url'], os.path.join(DIR, f'{fid}.srt'))


def duracao(p):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p],
                                capture_output=True, text=True).stdout)


if __name__ == '__main__':
    os.makedirs(DIR, exist_ok=True)
    refazer = set(sys.argv[1:])
    for fid, texto in FALAS:
        if fid in refazer or not os.path.exists(os.path.join(DIR, f'{fid}.mp3')):
            print('gerando', fid, flush=True)
            gerar(fid, texto)
    for fid, fim in CORTES.items():
        cortar(fid, fim)
    resumo = {fid: {'dur': round(duracao(os.path.join(DIR, f'{fid}.mp3')), 3), 'frases': [f for f in srt(os.path.join(DIR, f'{fid}.srt')) if f['a'] < CORTES.get(fid, 1e9)]}
              for fid, _ in FALAS}
    json.dump(resumo, open(os.path.join(DIR, 'falas.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    for fid, v in resumo.items():
        print(fid, v['dur'], '|', ' / '.join(f"{f['a']:.2f}-{f['z']:.2f} {f['texto']}" for f in v['frases']))
