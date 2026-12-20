# Narração com as vozes clonadas de um ambiente, pela API da Vibi (api.vibi.pro).
#
#   python3 -I estudio/narrar.py naturezaemcura allan "Texto falado." saida.wav
#   python3 -I estudio/narrar.py naturezaemcura thais roteiro.txt voz/voz_original.wav
#
# As vozes ficam em meta.json → ambientes.<id>.vozes.<quem> = { voice_id, provider, modelo, nome }.
# O texto pode ser a frase ou um arquivo .txt. A saída é WAV 48 kHz mono, pronta para o editar_voz.py
# de cada peça (voz/voz_original.wav). Cada fala gerada fica em estudio/.cache/vibi/, então rodar de
# novo com o mesmo texto não gasta crédito.
# A chave vai no cabeçalho xi-api-key: na nuvem o proxy injeta a chave salva no ambiente; no computador,
# exporte VIBI_API_KEY.
import hashlib, json, os, subprocess, sys, time, urllib.error, urllib.request

AQUI = os.path.dirname(os.path.abspath(__file__))
API = 'https://api.vibi.pro'
UA = 'curl/8.5.0'  # o Cloudflare da Vibi recusa o User-Agent padrão do Python
CACHE = os.path.join(AQUI, '.cache', 'vibi')


def _req(metodo, caminho, corpo=None):
    h = {'xi-api-key': os.environ.get('VIBI_API_KEY', 'proxy-injected'), 'content-type': 'application/json', 'user-agent': UA}
    dados = json.dumps(corpo).encode() if corpo is not None else None
    try:
        with urllib.request.urlopen(urllib.request.Request(API + caminho, data=dados, headers=h, method=metodo), timeout=120) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        raise SystemExit(f'Vibi {e.code}: {e.read()[:300].decode(errors="replace")}')


def voz(ambiente, quem):
    meta = json.load(open(os.path.join(AQUI, 'meta.json'), encoding='utf-8'))
    vozes = meta['ambientes'][ambiente].get('vozes', {})
    if quem not in vozes:
        raise SystemExit(f'voz "{quem}" não existe em {ambiente} (há: {", ".join(vozes) or "nenhuma"})')
    return vozes[quem]


def gerar_mp3(v, texto):
    modelo, prov = v.get('modelo', 'speech-2.8-hd'), v.get('provider', 'minimax')
    corpo = {'text': texto, 'model_id': modelo, 'provider': prov,
             'language_code': 'Portuguese' if prov == 'minimax' else 'pt'}
    chave = hashlib.sha1(json.dumps([v['voice_id'], corpo], sort_keys=True).encode()).hexdigest()[:16]
    os.makedirs(CACHE, exist_ok=True)
    mp3 = os.path.join(CACHE, chave + '.mp3')
    if os.path.exists(mp3):
        return mp3
    tid = _req('POST', f"/v1/text-to-speech/{v['voice_id']}?provider={prov}", corpo)['id']
    for _ in range(200):
        t = _req('GET', f'/v1/history/{tid}')
        if t['status'] == 'completed':
            break
        if t['status'] in ('failed', 'error'):
            raise SystemExit(f'Vibi falhou: {t.get("error")} {t.get("detail_error")}')
        time.sleep(1.5)
    else:
        raise SystemExit('Vibi demorou demais')
    with urllib.request.urlopen(urllib.request.Request(t['result']['audio_url'], headers={'user-agent': UA}), timeout=120) as r:
        open(mp3 + '.tmp', 'wb').write(r.read())
    os.replace(mp3 + '.tmp', mp3)
    json.dump({'texto': texto, 'voz': v, 'task': tid, 'creditos': t.get('credits_deducted')},
              open(mp3[:-4] + '.json', 'w', encoding='utf-8'), ensure_ascii=False)
    return mp3


def main():
    if len(sys.argv) != 5:
        raise SystemExit(__doc__ or 'uso: narrar.py AMBIENTE QUEM TEXTO|ARQUIVO.txt SAIDA.wav')
    ambiente, quem, texto, saida = sys.argv[1:]
    if texto.endswith('.txt') and os.path.exists(texto):
        texto = open(texto, encoding='utf-8').read().strip()
    mp3 = gerar_mp3(voz(ambiente, quem), texto)
    os.makedirs(os.path.dirname(os.path.abspath(saida)), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-ac', '1', '-ar', '48000', saida], check=True)
    print(saida)


if __name__ == '__main__':
    main()
