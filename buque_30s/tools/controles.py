"""Writes estudio.json (Estúdio controls) from the scene times in timing.json: python -I tools/controles.py
Existing values in estudio.json are kept (the user's edits win); new keys get the film's defaults."""
import json
from pathlib import Path
R = Path(__file__).resolve().parents[1]
T = json.loads((R / 'timing.json').read_text(encoding='utf8'))
S = T['scenes']
tr = lambda *ids: f"{S[ids[0] - 1]['t']:.1f}–{S[ids[-1] - 1]['end']:.1f} s".replace('.', ',')
todo = f"0–{T['dur']:.1f} s".replace('.', ',')
C = {}
def c(k, tipo, valor, rotulo, trecho, **x): C[k] = {'tipo': tipo, 'valor': valor, 'rotulo': rotulo, 'trecho': trecho, **x}
c('capa_topo', 'texto', 'como escolher um', 'Capa: linha de cima', tr(1))
c('capa_titulo', 'texto', 'buquê', 'Capa: título gigante (atrás da cabeça)', tr(1))
c('capa_base', 'texto', 'em 30 segundos', 'Capa: selo laranja', tr(1))
c('capa_escala', 'numero', 1, 'Capa: escala do título', tr(1))
c('capa_zoom', 'numero', .8, 'Capa: tamanho da atendente recortada', tr(1))
c('tres_titulo', 'texto', 'detalhes', 'Etiqueta ao lado do 3', tr(2))
c('lista_titulo', 'texto', 'antes de escolher', 'Checklist: título', tr(2) + ' e ' + tr(7))
c('item_1', 'texto', 'ocasião', 'Item 1 (checklist e capítulo 01)', todo)
c('item_2', 'texto', 'personalidade', 'Item 2 (checklist e capítulo 02)', todo)
c('item_3', 'texto', 'cor favorita', 'Item 3 (checklist e capítulo 03)', todo)
c('encontro', 'texto', 'encontro', 'Tela dividida: lado delicado', tr(3))
c('encontro_chip', 'texto', 'algo delicado', 'Tela dividida: selo do lado delicado', tr(3))
c('celebracao', 'texto', 'celebração', 'Tela dividida: lado volumoso', tr(3))
c('celebracao_chip', 'texto', 'mais presença', 'Tela dividida: selo do lado volumoso', tr(3))
c('receber', 'texto', 'quem vai receber', 'Etiqueta do doodle', tr(4))
c('discreta', 'texto', 'discreta', 'Slider: lado esquerdo', tr(5))
c('marcante', 'texto', 'marcante', 'Slider: lado direito', tr(5))
c('leve', 'texto', 'leve', 'Selo do buquê leve', tr(5))
c('formas', 'texto', 'formas', 'Selo 1 do lado marcante', tr(5))
c('contrastes', 'texto', 'contrastes', 'Selo 2 do lado marcante', tr(5))
c('vertigo_forca', 'numero', 1.5, 'Vertigo: quanto o fundo afasta (1 = nada)', tr(5))
c('partida', 'texto', 'ponto de partida', 'Etiqueta da cor favorita', tr(6))
c('paleta_txt', 'texto', 'a paleta se espalha', 'Selo da paleta', tr(6))
c('cor_favorita', 'cor', '#EE8418', 'Cor favorita (a que fica colorida)', tr(6))
c('tolerancia_cor', 'numero', .055, 'Cor favorita: tolerância do matiz (0,02–0,12)', tr(6))
c('cinza_forca', 'numero', 0, 'Cinza em volta da cor favorita (0 = cores originais; 0,86 = efeito antigo)', tr(6))
c('cor_pele', 'numero', .45, 'Quanto da cor da atendente volta (0–1)', tr(6))
c('paleta_cores', 'texto', '#F2C230,#C8202F,#F4B8C8,#FFFFFF,#5C8F3A', 'Cores da paleta que se espalha (vírgula)', tr(6))
c('salva', 'texto', 'salva para a próxima escolha', 'CTA final', tr(7))
c('legendas', 'booleano', True, 'Legendas na tela', todo)
c('tamanho_legenda', 'numero', 78, 'Tamanho da legenda (px)', todo)
c('legenda_y', 'numero', 1440, 'Altura padrão da legenda (px do topo)', todo)
c('destaques', 'texto', 'ocasiao,personalidade,cor,favorita,encontro,delicado,celebracao,marcante,discreta,leve,formas,contrastes,partida,salva,presente,pronto,detalhes,tres,3',
  'Palavras em destaque laranja (sem acento, vírgula) — cada uma ganha um clique', todo)
c('cor_papel', 'cor', '#FBF3E6', 'Cor do papel', todo)
c('cor_tinta', 'cor', '#1D4F2A', 'Cor da tinta (verde da marca)', todo)
c('cor_destaque', 'cor', '#EE8418', 'Cor de destaque (laranja da marca)', todo)
c('zoom_corte', 'numero', 1.09, 'Zoom nos cortes de pausa', todo)
c('grao', 'numero', .07, 'Grão de papel por cima de tudo', todo)
c('trilha', 'booleano', True, 'Trilha leve sintetizada por baixo da voz (audio.mjs)', todo)
c('volume_trilha', 'numero', .5, 'Volume da trilha (0–1)', todo)
c('volume_sfx', 'numero', 1, 'Volume dos efeitos sonoros', todo)
p = R / 'estudio.json'
old = json.loads(p.read_text(encoding='utf8')).get('controles', {}) if p.exists() else {}
for k, v in C.items():
    if k in old: v['valor'] = old[k]['valor']
out = {'w': 1080, 'h': 1920, 'fps': 30, 'dur': T['dur'], 'pagina': 'index.html', 'audio': 'out/mix.wav', 'seletor': '#film', 'controles': C}
p.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding='utf8')
print(len(C), 'controles')
