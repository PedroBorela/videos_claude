# Vozes da Vibi (api.vibi.pro, vozes ElevenLabs). A chave vai no cabeçalho xi-api-key:
# na nuvem o proxy injeta a chave salva no ambiente; localmente, exporte VIBI_API_KEY.
# Cada fala gerada fica em voz/vibi_cache/<hash>.mp3, então rodar de novo não gasta crédito.
import hashlib, json, os, subprocess, time, urllib.request
import numpy as np

API = 'https://api.vibi.pro'
UA = 'colonia-motivos/1.0 (curl compatible)'  # o Cloudflare da Vibi recusa o User-Agent padrão do Python
CACHE = 'voz/vibi_cache'

# vozes escolhidas (biblioteca compartilhada da ElevenLabs, português do Brasil)
VOZES = {
    'thais': {'voice_id': 'UZ8QqWVrz7tMdxiglcLh', 'nome': 'Livia - Warm, Expressive and Calm'},
    'mae':   {'voice_id': 'hd5xzUNI8bF3Lvk3KkTO', 'nome': 'Juliana Barbieri - Expressive and Warm'},
}
MODELO = 'eleven_v3'


def _req(metodo, caminho, corpo=None):
    h = {'xi-api-key': os.environ.get('VIBI_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json', 'User-Agent': UA}
    dados = json.dumps(corpo).encode() if corpo is not None else None
    with urllib.request.urlopen(urllib.request.Request(API + caminho, data=dados, headers=h, method=metodo), timeout=60) as r:
        return json.load(r)


def falar(texto, voz, vel=1.0, estab=0.5, modelo=MODELO):
    """Gera (ou pega do cache) a fala e devolve float32 mono 48 kHz, sem o silêncio das pontas."""
    vid = VOZES[voz]['voice_id'] if voz in VOZES else voz
    cfg = {'text': texto, 'model_id': modelo, 'language_code': 'pt',
           'voice_settings': {'stability': estab, 'speed': vel}}
    chave = hashlib.sha1(json.dumps([vid, cfg], sort_keys=True).encode()).hexdigest()[:16]
    os.makedirs(CACHE, exist_ok=True)
    mp3 = os.path.join(CACHE, chave + '.mp3')
    if not os.path.exists(mp3):
        tid = _req('POST', f'/v1/text-to-speech/{vid}', cfg)['id']
        for _ in range(180):
            t = _req('GET', f'/v1/history/{tid}')
            if t['status'] == 'completed': break
            if t['status'] == 'failed': raise RuntimeError(f'Vibi falhou: {t.get("error")} — {texto!r}')
            time.sleep(1.5)
        else:
            raise TimeoutError(texto)
        url = t['result']['audio_url']
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=120) as r:
            open(mp3 + '.tmp', 'wb').write(r.read())
        os.replace(mp3 + '.tmp', mp3)
        json.dump({'texto': texto, 'voz': voz, 'cfg': cfg, 'task': tid}, open(mp3[:-4] + '.json', 'w'), ensure_ascii=False)
    s = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', mp3, '-f', 'f32le', '-ac', '1', '-ar', '48000', '-'],
                                     capture_output=True, check=True).stdout, np.float32).copy()
    a = np.abs(s); lim = max(0.01, a.max() * 0.04); on = np.where(a > lim)[0]
    return s[max(0, on[0] - 960): on[-1] + 2400]
