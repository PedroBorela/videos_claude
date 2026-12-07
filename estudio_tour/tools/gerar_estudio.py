# Gera estudio.json a partir dos controles que film.js lê (cv_ / lista_), com rótulo e trecho de cada um.
# python3 -I tools/gerar_estudio.py   (rodar na pasta estudio_tour, depois de tools/editar_voz.py)
import json, re

src = open('film.js', encoding='utf-8').read()
tempo = json.load(open('tempo.json'))
DUR = tempo['dur']
ANC = tempo['ancoras']
def ed(s):  # segundos da fala → segundos do filme (segue as âncoras de tempo.json, com as pausas cortadas)
    d = 2 * s
    if d <= ANC[0][0]: return 0.0
    for (d0, t0), (d1, t1) in zip(ANC, ANC[1:]):
        if d0 <= d <= d1: return round(t0 + (d - d0) / (d1 - d0) * (t1 - t0), 1)
    return round(ANC[-1][1] + (d - ANC[-1][0]) * 0.5, 1)
CENAS = {  # cabeçalho no film.js → (início, fim) em segundos da fala
    1: (0, 2.6), 2: (2.6, 10.3), 3: (10.3, 16.85), 4: (16.85, 25.42), 5: (25.42, 30.55), 6: (30.55, 36.6), 7: (36.6, 44.0), 8: (44.0, 49.62), 9: (49.62, None),
}
ROTULO = {
    'corRoxo': 'Roxo principal', 'corTitulo1': 'Título: topo do degradê', 'corTitulo2': 'Título: base do degradê', 'corVerde': 'Verde de destaque',
    'mapaRua': 'Mapa: nome da rua', 'bairro': 'Mapa: bairro', 'zapBoasVindas': 'WhatsApp: mensagem de boas-vindas', 'listaTitulo': 'Lista: título',
    'fora1': 'Lá fora: linha 1', 'fora2': 'Lá fora: linha 2', 'fora3': 'Lá fora: linha 3',
    'notif1': 'Notificação 1: título', 'notif1b': 'Notificação 1: texto', 'notif2': 'Notificação 2: título', 'notif2b': 'Notificação 2: texto',
    'notif3': 'Notificação 3: título', 'notif3b': 'Notificação 3: texto', 'notif4': 'Notificação 4: título', 'notif4b': 'Notificação 4: texto',
    'notif5': 'Notificação 5: título', 'notif5b': 'Notificação 5: texto',
    'dentro1': 'Aqui dentro: linha 1', 'dentro2': 'Aqui dentro: linha 2', 'natureza0': 'Marca: frase pequena', 'estudioPilula': 'Marca: pílula',
    'endereco': 'Endereço', 'espaco0': 'Espaço: frase pequena', 'espaco1': 'Espaço: cartão 1', 'espaco2': 'Espaço: cartão 2', 'espaco3': 'Espaço: cartão 3',
    'espaco4': 'Desacelerar: frase pequena', 'espaco5': 'Desacelerar: título',
    'listaItens': 'Lista: os cinco itens', 'lupaTapete': 'Lupa: tapete', 'lupaAlmofada': 'Lupa: almofada', 'ceu1': 'Céu: título', 'ceu2': 'Céu: frase',
    'lupaUkulele': 'Lupa: ukulele', 'lupaSinos': 'Lupa: sinos', 'nuvens': 'Nuvens: título',
    'cafe1': 'Café: título, linha 1', 'cafe2': 'Café: título, linha 2', 'cafe3': 'Café: frase', 'lupaCafe': 'Café: etiqueta da lupa',
    'thais0': 'Thaís: frase pequena', 'thaisNome': 'Thaís: nome', 'thaisPilula': 'Thaís: pílula', 'thais1': 'Detalhes: título', 'thais2': 'Detalhes: título 2', 'thais3': 'Família: frase',
    'turmasTem': 'Turmas: título', 'turmasTitulo': 'Turmas: título de baixo', 'turmasSelo': 'Turmas: selo da Mandala',
    'turma1': 'Turma 1: nome', 'horario1': 'Turma 1: dias e horário', 'turma2': 'Turma 2: nome', 'horario2': 'Turma 2: dias e horário',
    'turma3': 'Turma 3: nome', 'horario3': 'Turma 3: dias e horário', 'turma4': 'Turma 4: nome', 'horario4': 'Turma 4: dia e horário',
    'chamada1': 'Chamada: título, linha 1', 'chamada2': 'Chamada: título, linha 2', 'chamada3': 'Chamada: frase', 'whatsapp': 'WhatsApp',
    'zapMensagem': 'WhatsApp: mensagem digitada', 'zapResposta': 'WhatsApp: resposta', 'carimboVaga': 'Carimbo (linhas separadas por |)',
    'manuscrito': 'Fecho: assinatura manuscrita', 'instagram': 'Instagram',
}
heads = [(m.start(), int(m.group(1))) for m in re.finditer(r'^// (\d+) · ', src, re.M)]
ctrl = {}
for m in re.finditer(r"(cv_|lista_)\('(\w+)', (\[[^\]]*\]|'[^']*')\)", src):
    kind, key, raw = m.groups()
    if key == 'selo' or key in ctrl: continue
    val = ' | '.join(json.loads(raw.replace("'", '"'))) if kind == 'lista_' else raw[1:-1]
    cena = max([n for p, n in heads if p < m.start()], default=0)
    if key.startswith('cor') or cena == 0: trecho = 'todo o filme'
    else:
        a, b = CENAS[cena]; trecho = f'{ed(a)}–{ed(b) if b else DUR} s'.replace('.', ',')
    tipo = 'cor' if key.startswith('cor') else 'texto'
    ctrl[key] = {'tipo': tipo, 'rotulo': ROTULO.get(key, key), 'valor': int(val) if tipo == 'numero' else val, 'trecho': trecho}
faltam = [k for k in ctrl if k not in ROTULO]
assert not faltam, faltam
json.dump({'w': 1080, 'h': 1920, 'fps': 60, 'dur': DUR, 'pagina': 'index.html', 'audio': 'out/score.wav', 'seletor': '', 'controles': ctrl},
          open('estudio.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print(len(ctrl), 'controles, dur', DUR)
