# Gera estudio.json a partir dos controles que film.js lê (cv_ / lista_), com rótulo e trecho de cada um.
# python3 -I tools/gerar_estudio.py   (rodar na pasta yoga_aulas, depois de tools/editar_voz.py)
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
    1: (0, 12.28), 2: (12.28, 19.7), 3: (19.7, 30.95), 4: (30.95, 37.75), 5: (37.75, 44.6), 6: (44.6, 50.55),
    7: (50.55, 56.4), 8: (56.4, 63.38), 9: (63.38, 68.0), 10: (68.0, 75.65), 11: (75.65, 85.55), 12: (85.55, 88.95), 13: (88.95, None),
}
ROTULO = {
    'corRoxo': 'Roxo principal', 'corTitulo1': 'Título: topo do degradê', 'corTitulo2': 'Título: base do degradê', 'corVerde': 'Verde de destaque',
    'gancho1': 'Gancho: título, linha 1', 'gancho2': 'Gancho: título, linha 2',
    'adulto1': 'Adulto: frase pequena', 'adulto2': 'Adulto: destaque', 'crianca1': 'Criança: frase pequena', 'crianca2': 'Criança: destaque',
    'teen1': 'Adolescente: frase pequena', 'teen2': 'Adolescente: destaque',
    'no1': 'O nó: frase pequena', 'no2': 'O nó: título', 'noSelo': 'O nó: carimbo',
    'brasilSabia': 'Brasil: pílula do topo', 'ansia1': 'Brasil: título, linha 1', 'ansia2': 'Brasil: título, linha 2', 'ansia3': 'Brasil: título, linha 3',
    'ansiaDado': 'Brasil: dado', 'ansiaFonte': 'Brasil: fonte',
    'quiz1': 'Quiz: título, linha 1', 'quiz2': 'Quiz: título, linha 2', 'quizPergunta': 'Quiz: pergunta (2 linhas, separadas por |)', 'quizOpcoes': 'Quiz: opções A | B | C',
    'podioMeta': 'Pódio: pílula do estudo', 'podioSub': 'Pódio: subtítulo', 'podio1': 'Pódio: título, linha 1', 'podio2': 'Pódio: título, linha 2',
    'podioNomes': 'Pódio: 2º | 1º | 3º lugar', 'podioFonte': 'Pódio: fonte',
    'virada1': 'Virada: frase pequena', 'virada2': 'Virada: pergunta, linha 1', 'virada3': 'Virada: pergunta, linha 2', 'virada4': 'Virada: resposta, linha 1', 'virada5': 'Virada: resposta, linha 2',
    'mandala1': 'Mandala: frase pequena', 'mandala2': 'Mandala: título', 'mandalaMinutos': 'Mandala: pílula do tempo', 'mandala3': 'Mandala: resultado', 'mandalaFonte': 'Mandala: fonte',
    'arte1': 'Arte: título', 'arteBeneficios': 'Arte: os três benefícios',
    'natureza1': 'Natureza: frase pequena', 'natureza2': 'Natureza: título, linha 1', 'natureza3': 'Natureza: título, linha 2', 'naturezaCasa': 'Natureza: pílula',
    'thaisNome': 'Professora: nome', 'thaisPilula': 'Professora: pílula', 'thaisSelo': 'Professora: carimbo (linhas separadas por |)', 'thaisGuia': 'Professora: frase',
    'turmas1': 'Turmas: título, linha 1', 'turmas2': 'Turmas: título, linha 2',
    'kidsNome': 'Kids: nome', 'kidsDias': 'Kids: dias e horário', 'kidsSub': 'Kids: frase',
    'teensNome': 'Adolescentes: nome', 'teensDias': 'Adolescentes: dias e horário', 'teensSub': 'Adolescentes: frase',
    'adultosNome': 'Adultos: nome', 'adultosDias': 'Adultos: dias e horário', 'adultosSub': 'Adultos: frase',
    'mandalaNome': 'Mandala Yoga: nome', 'mandalaDias': 'Mandala Yoga: dia e horário', 'mandalaSub': 'Mandala Yoga: público',
    'valores1': 'Valores: título', 'preco1Nome': 'Etiqueta 1: nome', 'preco1': 'Etiqueta 1: valor (R$)', 'preco1Sub': 'Etiqueta 1: rodapé',
    'preco2Nome': 'Etiqueta 2: nome', 'preco2': 'Etiqueta 2: valor (R$)', 'preco2Sub': 'Etiqueta 2: rodapé',
    'preco3Nome': 'Etiqueta 3: nome', 'preco3': 'Etiqueta 3: valor (R$)', 'preco3Sub': 'Etiqueta 3: rodapé',
    'valoresTodas': 'Valores: pílula de baixo', 'valoresSelo1': 'Valores: carimbo, linha 1', 'valoresSelo2': 'Valores: carimbo, linha 2',
    'chamada1': 'Chamada: título, linha 1', 'chamada2': 'Chamada: título, linha 2', 'whatsapp': 'WhatsApp', 'instagram': 'Instagram', 'enderecoCompleto': 'Endereço',
    'fecho1': 'Fecho: frase', 'manuscrito': 'Fecho: assinatura manuscrita', 'fechoPilula': 'Fecho: pílula das turmas',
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
    tipo = 'cor' if key.startswith('cor') else 'numero' if re.fullmatch(r'preco\d', key) else 'texto'
    ctrl[key] = {'tipo': tipo, 'rotulo': ROTULO.get(key, key), 'valor': int(val) if tipo == 'numero' else val, 'trecho': trecho}
faltam = [k for k in ctrl if k not in ROTULO]
assert not faltam, faltam
json.dump({'w': 1080, 'h': 1920, 'fps': 60, 'dur': DUR, 'pagina': 'index.html', 'audio': 'out/score.wav', 'seletor': '', 'controles': ctrl},
          open('estudio.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print(len(ctrl), 'controles, dur', DUR)
