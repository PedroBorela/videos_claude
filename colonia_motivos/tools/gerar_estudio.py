# Gera estudio.json a partir dos controles que film.js lê (cv_ / lista_), com rótulo e trecho de cada um.
# python3 -I tools/gerar_estudio.py   (rodar na pasta colonia_motivos, depois de tools/alinhar.py)
# Os trechos saem de falas.json: trocou a voz, rode de novo e os trechos acompanham.
import json, re

src = open('film.js', encoding='utf-8').read()
FALAS = json.load(open('falas.json'))
DUR = round(FALAS[-1]['t1'] + 2.4, 2)
CENAS = {1: (0, 1), 2: (2, 2), 3: (3, 7), 4: (8, 8), 5: (9, 9), 6: (10, 10), 7: (11, None)}  # cabeçalho no film.js → frases
ROTULO = {
    'corRoxo': 'Roxo principal', 'corTitulo1': 'Título: topo do degradê', 'corTitulo2': 'Título: base do degradê', 'corVerde': 'Verde de destaque',
    'zapBoasVindas': 'WhatsApp: mensagem de boas-vindas',
    'relatorioApps': 'Relatório: apps mais usados (nome · tempo, separados por |)', 'relatorioTitulo': 'Relatório: título', 'relatorioSub': 'Relatório: subtítulo',
    'relatorioAlta': 'Relatório: alerta de aumento', 'relatorioMaisUsados': 'Relatório: rótulo da lista', 'relatorioLimitar': 'Relatório: botão de limite',
    'galeriaTitulo': 'Galeria: título', 'galeriaSub': 'Galeria: subtítulo', 'placarRotulo': 'Placar: linha 1', 'placarRotulo2': 'Placar: linha 2',
    'frio1': 'Notificação fria 1: título', 'frio1b': 'Notificação fria 1: texto', 'frio2': 'Notificação fria 2: título', 'frio2b': 'Notificação fria 2: texto',
    'frio3': 'Notificação fria 3: título', 'frio3b': 'Notificação fria 3: texto', 'frio4': 'Notificação fria 4: título', 'frio4b': 'Notificação fria 4: texto',
    'porDia': 'Gancho: "por dia"', 'imagina1': 'Título: linha 1', 'imagina2': 'Título: linha 2', 'notifApp': 'Notificações quentes: nome do app',
    'chatFrio': 'Motivo 3: nome do grupo no celular', 'elesCriam': 'Motivo 2: selo', 'vamosBrincar': 'Motivo 3: balão', 'barraOrgulho': 'Motivo 4: rótulo da barra',
    'fuiEu': 'Motivo 4: selo', 'videoEsquece': 'Motivo 5: pílula cinza', 'vividoFica': 'Motivo 5: pílula verde',
    'oferta1': 'Oferta: título, linha 1', 'oferta2': 'Oferta: título, linha 2', 'ofertaPilula': 'Oferta: pílula', 'ofertaVivo': 'Oferta: selo ao vivo',
    'ofertaTempo': 'Oferta: chamada', 'horario': 'Horário', 'idade': 'Idade', 'ofertaTitulo': 'Oferta: frase de baixo',
    'preco1Nome': 'Preço 1: nome', 'preco1': 'Preço 1: valor (R$)', 'preco1Sub': 'Preço 1: detalhe', 'preco2Nome': 'Preço 2: nome', 'preco2': 'Preço 2: valor (R$)',
    'preco2Sub': 'Preço 2: detalhe', 'preco3Nome': 'Preço 3: nome', 'preco3': 'Preço 3: valor (R$)', 'preco3Sub': 'Preço 3: detalhe',
    'mes1': 'Calendário: mês 1', 'mes2': 'Calendário: mês 2', 'legenda1': 'Calendário: legenda lilás', 'legenda2': 'Calendário: legenda verde',
    'janeiro1': 'Janeiro: linha 1', 'janeiro2': 'Janeiro: linha 2', 'whatsapp': 'WhatsApp', 'zapMensagem': 'WhatsApp: mensagem digitada',
    'zapResposta': 'WhatsApp: resposta', 'carimboVagas': 'Carimbo (linhas separadas por |)', 'manuscrito': 'Fecho: assinatura manuscrita',
    'relatorioFinal': 'Fecho: relatório, linha 1', 'relatorioFinal2': 'Fecho: relatório, linha 2', 'instagram': 'Instagram', 'endereco': 'Endereço',
}
ROTULO |= {
    'a1Fala1': 'Abertura 1: mãe, fala 1', 'a1Fala2': 'Abertura 1: mãe, fala 2', 'a1Grito': 'Abertura 1: grito da mãe', 'a1Thais3': 'Abertura 1: Thaís, linha 3',
    'a2Fala1': 'Abertura 2: mãe, fala 1', 'a2Fala3': 'Abertura 2: mãe, fala 3', 'a2Ferias': 'Abertura 2: pílula "nessas férias"', 'a2Grito': 'Abertura 2: grito da mãe', 'a2Thais3': 'Abertura 2: Thaís, linha 3', 'a2Filhos': 'Abertura 2: filhos (nome · idade, separados por |)',
    'a2App': 'Abertura 2: nome do app', 'a2AppSub': 'Abertura 2: subtítulo do app', 'a2Limite': 'Abertura 2: limite sugerido', 'a2Alerta': 'Abertura 2: alerta',
    'thaisAbre1': 'Aberturas: Thaís, linha 1', 'thaisAbre2': 'Aberturas: Thaís, linha 2', 'thaisNome': 'Aberturas: nome da Thaís',
}
for n in range(1, 6):
    ROTULO |= {f'motivo{n}a': f'Motivo {n}: título, linha 1', f'motivo{n}b': f'Motivo {n}: título, linha 2', f'notif{n}': f'Motivo {n}: notificação, título',
               f'notif{n}b': f'Motivo {n}: notificação, texto', f'pilulas{n}': f'Motivo {n}: palavras (separadas por |)'}
fmt = lambda x: f'{x:.1f}'.replace('.', ',')
def trecho(a, b):
    t0 = max(0, FALAS[a]['t0'] - 0.3); t1 = DUR if b is None else FALAS[b + 1]['t0'] if b + 1 < len(FALAS) else DUR
    return f'{fmt(t0)}–{fmt(t1)} s'
heads = [(m.start(), int(m.group(1))) for m in re.finditer(r'^// (\d+) · ', src, re.M)]
ctrl = {}
for m in re.finditer(r"(cv_|lista_)\('(\w+)', (\[[^\]]*\]|'[^']*')\)", src):
    kind, key, raw = m.groups()
    if key == 'selo' or key in ctrl: continue
    val = ' | '.join(json.loads(raw.replace("'", '"'))) if kind == 'lista_' else raw[1:-1]
    cena = max([n for p, n in heads if p < m.start()], default=0)
    mm = re.match(r'(motivo|notif|pilulas)(\d)', key)
    if key.startswith('cor') or key in ('zapBoasVindas', 'placarRotulo', 'placarRotulo2', 'notifApp'): tr = 'todo o filme'
    elif mm: tr = trecho(int(mm.group(2)) + 2, int(mm.group(2)) + 2)
    elif cena == 0 and (key.startswith(('a1', 'a2', 'thais'))): tr = 'abertura alternativa, 0–10 s'
    elif cena == 0: tr = trecho(0, 2) if key.startswith(('relatorio', 'frio')) else trecho(7, 7) if key.startswith('galeria') else 'todo o filme'
    else: tr = trecho(*CENAS[cena])
    tipo = 'cor' if key.startswith('cor') else 'texto'
    ctrl[key] = {'tipo': tipo, 'rotulo': ROTULO.get(key, key), 'valor': val, 'trecho': tr}
faltam = [k for k in ctrl if k not in ROTULO]
assert not faltam, faltam
json.dump({'w': 1080, 'h': 1920, 'fps': 60, 'dur': DUR, 'pagina': 'index.html', 'audio': 'out/score.wav', 'seletor': '', 'controles': ctrl},
          open('estudio.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print(len(ctrl), 'controles, dur', DUR)
