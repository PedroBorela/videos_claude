"""Gera o Checklist Semanal v2 dos Primeiros Socorros Emocionais (Natureza Psi).

Uso: python3 planilha_v2.py <saida.xlsx>
"""
import sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule, ColorScaleRule, FormulaRule
from openpyxl.utils import get_column_letter

ARDOSIA = "2C3E50"   # títulos, faixas
VERDE = "2F8F6F"     # só dado e aviso de segurança
CINZA = "E6EAEE"     # apoio
CINZA2 = "F4F6F8"
BRANCO = "FFFFFF"
ALERTA = "F6D5D1"
FONTE = "Arial"

fino = Side(style="thin", color="C9D1D9")
borda = Border(left=fino, right=fino, top=fino, bottom=fino)

def f(sz=10, b=False, cor="1F2A36", i=False):
    return Font(name=FONTE, size=sz, bold=b, color=cor, italic=i)

def fill(c):
    return PatternFill("solid", fgColor=c)

def titulo(ws, txt, sub, ncols):
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=ncols)
    ws.cell(1, 1, txt).font = f(15, True, BRANCO)
    ws.cell(1, 1).fill = fill(ARDOSIA)
    ws.cell(1, 1).alignment = Alignment(vertical="center", indent=1)
    ws.row_dimensions[1].height = 32
    for c in range(1, ncols + 1):
        ws.cell(1, c).fill = fill(ARDOSIA)
    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=ncols)
    ws.cell(2, 1, sub).font = f(9, False, "5B6B7A", True)
    ws.cell(2, 1).alignment = Alignment(indent=1)

def cab(ws, row, vals, cor=ARDOSIA):
    for j, v in enumerate(vals, 1):
        c = ws.cell(row, j, v)
        c.font = f(10, True, BRANCO)
        c.fill = fill(cor)
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        c.border = borda
    ws.row_dimensions[row].height = 30

def texto(ws, row, txt, ncols, sz=10, b=False, cor="1F2A36", bg=None, h=None):
    ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=ncols)
    c = ws.cell(row, 1, txt)
    c.font = f(sz, b, cor)
    c.alignment = Alignment(wrap_text=True, vertical="top", indent=1)
    if bg:
        for j in range(1, ncols + 1):
            ws.cell(row, j).fill = fill(bg)
    if h:
        ws.row_dimensions[row].height = h

wb = Workbook()

# ---------------------------------------------------------------- Como usar
ws = wb.active
ws.title = "Como usar"
ws.column_dimensions["A"].width = 100
ws.sheet_view.showGridLines = False
titulo(ws, "CHECKLIST DO AUTOCUIDADO INTEGRAL · v2",
       "Primeiros Socorros Emocionais · Método P.A.R.E. · Allan Borela, psicólogo clínico (CRP-04/75966)", 1)
linhas = [
    ("PARA QUE SERVE", True, ARDOSIA, None),
    ("É seu instrumento de auto-observação. Não é para ser perfeito: é para tomar consciência. "
     "Marcar todo dia já constrói consciência, mesmo antes de qualquer mudança acontecer.", False, None, None),
    ("", False, None, None),
    ("AS ABAS", True, ARDOSIA, None),
    ("• Semana 1 a Semana 4: o checklist diário. Leva 2 a 3 minutos, no fim do dia.", False, None, None),
    ("• Registro do P.A.R.E.: cada vez que usar o método, anote como estava antes e depois (0 a 10). "
     "Em poucas semanas você vê, em números, o quanto ele funciona para você.", False, None, None),
    ("• Painel do mês: preenche sozinho a partir das quatro semanas. Você só responde às perguntas.", False, None, None),
    ("• Reflexões semanais: oito perguntas para fechar a semana.", False, None, None),
    ("• Referência rápida: os 11 Passos, o P.A.R.E., as três versões e os contatos de ajuda.", False, None, None),
    ("", False, None, None),
    ("COMO PREENCHER", True, ARDOSIA, None),
    ("1. Nas linhas de ✓ / ½ / ✗, clique na célula e escolha na lista. ½ conta como meio dia.", False, None, None),
    ("2. Notas de 0 a 10: 0 é o pior possível, 10 é o melhor possível.", False, None, None),
    ("3. Minutos e litros: digite só o número (ex.: 20 ou 1,5). A coluna da direita soma a semana.", False, None, None),
    ("4. Temperatura emocional: como foi o dia por dentro, de 0 (péssimo) a 10 (excelente).", False, None, None),
    ("5. Leve a planilha para o seu psicólogo, se tiver um. É um ótimo material de sessão.", False, None, None),
    ("", False, None, None),
    ("SE A TEMPERATURA FICAR BAIXA", True, BRANCO, VERDE),
    ("Se a sua temperatura emocional ficar em 3 ou menos por três dias ou mais na semana, a própria planilha vai avisar. "
     "É um sinal para conversar com um profissional. Em sofrimento intenso ou se pensar em se machucar: "
     "CVV 188 (24 horas, gratuito) · SAMU 192 · CAPS da sua cidade.", False, None, CINZA),
    ("", False, None, None),
    ("Não busque perfeição. Busque consciência. A consciência cria a possibilidade de mudança.", True, VERDE, None),
]
r = 4
for txt, b, cor, bg in linhas:
    c = ws.cell(r, 1, txt)
    c.font = f(11 if b else 10, b, cor or "1F2A36")
    c.alignment = Alignment(wrap_text=True, vertical="top", indent=1)
    if bg:
        c.fill = fill(bg)
    if len(txt) > 110:
        ws.row_dimensions[r].height = 30 if len(txt) < 220 else 44
    r += 1

# ---------------------------------------------------------------- Semanas
DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"]
# (rótulo, tipo, fórmula do resumo)  tipo: nota | marca | num | versao
ITENS = [
    ("1. Sono · qualidade (0 a 10)", "nota", "media"),
    ("2. Alimentação · qualidade (0 a 10)", "nota", "media"),
    ("3. Água · litros", "num", "media"),
    ("4. Força / ginástica", "marca", "dias"),
    ("5. Aeróbico · minutos", "num", "soma"),
    ("6. Respiração consciente · minutos", "num", "soma"),
    ("7. Relaxamento", "marca", "dias"),
    ("8. Alongamento / mobilidade · minutos", "num", "soma"),
    ("9. Meditação · minutos", "num", "soma"),
    ("10. Vínculo significativo", "marca", "dias"),
    ("11. Estudo / leitura · minutos", "num", "soma"),
    ("Temperatura emocional (0 a 10)", "nota", "media"),
    ("P.A.R.E. · versão usada hoje", "versao", "usos"),
]
RESUMO_ROT = {"media": "média", "soma": "total", "dias": "dias", "usos": "dias"}
VERSOES = '"Essencial,Intermediária,Emergencial,Só o P,Não usei"'
L0 = 5  # primeira linha de itens
TEMP_ROW = L0 + 11
PARE_ROW = L0 + 12

for s in range(1, 5):
    ws = wb.create_sheet(f"Semana {s}")
    ws.sheet_view.showGridLines = False
    titulo(ws, f"SEMANA {s} · CHECKLIST DO AUTOCUIDADO INTEGRAL",
           "Semana de ____/____ a ____/____ · Preencha no fim do dia, em 2 a 3 minutos", 10)
    cab(ws, 4, ["Passo"] + DIAS + ["Resumo", "Unidade"])
    dv_marca = DataValidation(type="list", formula1='"✓,½,✗"', allow_blank=True)
    dv_nota = DataValidation(type="whole", operator="between", formula1="0", formula2="10", allow_blank=True,
                             error="Use um número inteiro de 0 a 10.", errorTitle="Nota de 0 a 10")
    dv_num = DataValidation(type="decimal", operator="between", formula1="0", formula2="600", allow_blank=True,
                            error="Digite só o número (minutos ou litros).", errorTitle="Número")
    dv_ver = DataValidation(type="list", formula1=VERSOES, allow_blank=True)
    for dv in (dv_marca, dv_nota, dv_num, dv_ver):
        dv.showErrorMessage = True
        ws.add_data_validation(dv)
    for i, (rot, tipo, res) in enumerate(ITENS):
        row = L0 + i
        destaque = tipo == "versao" or rot.startswith("Temperatura")
        a = ws.cell(row, 1, rot)
        a.font = f(10, True, ARDOSIA if not destaque else BRANCO)
        a.fill = fill(CINZA if not destaque else (VERDE if rot.startswith("Temperatura") else ARDOSIA))
        a.alignment = Alignment(vertical="center", indent=1)
        a.border = borda
        rng = f"B{row}:H{row}"
        for c in range(2, 9):
            cell = ws.cell(row, c)
            cell.alignment = Alignment(horizontal="center", vertical="center")
            cell.border = borda
            cell.font = f(10)
            cell.fill = fill(BRANCO if i % 2 == 0 else CINZA2)
        {"marca": dv_marca, "nota": dv_nota, "num": dv_num, "versao": dv_ver}[tipo].add(rng)
        if res == "media":
            frm = f'=IF(COUNT({rng})=0,"",ROUND(AVERAGE({rng}),1))'
        elif res == "soma":
            frm = f'=IF(COUNT({rng})=0,"",SUM({rng}))'
        elif res == "dias":
            frm = f'=IF(COUNTA({rng})=0,"",COUNTIF({rng},"✓")+0.5*COUNTIF({rng},"½"))'
        else:
            frm = f'=IF(COUNTA({rng})=0,"",COUNTA({rng})-COUNTIF({rng},"Não usei"))'
        rc = ws.cell(row, 9, frm)
        rc.font = f(10, True, VERDE)
        rc.alignment = Alignment(horizontal="center", vertical="center")
        rc.border = borda
        rc.fill = fill(CINZA2)
        uc = ws.cell(row, 10, RESUMO_ROT[res] + (" (L/dia)" if "litros" in rot else ""))
        uc.font = f(9, False, "5B6B7A", True)
        uc.alignment = Alignment(vertical="center")
        ws.row_dimensions[row].height = 22
        if tipo == "nota":
            ws.conditional_formatting.add(rng, ColorScaleRule(
                start_type="num", start_value=0, start_color="F2C4BD",
                mid_type="num", mid_value=5, mid_color="FFFFFF",
                end_type="num", end_value=10, end_color="BFE3D5"))
        if tipo == "marca":
            ws.conditional_formatting.add(rng, CellIsRule(operator="equal", formula=['"✓"'], fill=fill("BFE3D5")))
            ws.conditional_formatting.add(rng, CellIsRule(operator="equal", formula=['"½"'], fill=fill("E3F1EB")))
    # alerta de segurança
    ar = PARE_ROW + 2
    ws.merge_cells(start_row=ar, start_column=1, end_row=ar, end_column=10)
    t = f"B{TEMP_ROW}:H{TEMP_ROW}"
    ws.cell(ar, 1, (f'=IF(COUNTIF({t},"<=3")>=3,"⚠ Sua temperatura ficou em 3 ou menos em '
                    f'"&COUNTIF({t},"<=3")&" dias. Vale conversar com um psicólogo. Em sofrimento intenso: '
                    f'CVV 188 (24h, gratuito) · SAMU 192.","")'))
    ws.cell(ar, 1).font = f(10, True, "8A2B1F")
    ws.cell(ar, 1).alignment = Alignment(wrap_text=True, vertical="center", indent=1)
    ws.conditional_formatting.add(f"A{ar}:J{ar}", FormulaRule(
        formula=[f'COUNTIF($B${TEMP_ROW}:$H${TEMP_ROW},"<=3")>=3'], fill=fill(ALERTA)))
    ws.row_dimensions[ar].height = 30
    # observações
    ob = ar + 2
    ws.merge_cells(start_row=ob, start_column=1, end_row=ob, end_column=10)
    ws.cell(ob, 1, "OBSERVAÇÕES DA SEMANA").font = f(10, True, BRANCO)
    for c in range(1, 11):
        ws.cell(ob, c).fill = fill(ARDOSIA)
    ws.cell(ob, 1).alignment = Alignment(indent=1, vertical="center")
    ws.merge_cells(start_row=ob + 1, start_column=1, end_row=ob + 5, end_column=10)
    ws.cell(ob + 1, 1).alignment = Alignment(wrap_text=True, vertical="top")
    for rr in range(ob + 1, ob + 6):
        for c in range(1, 11):
            ws.cell(rr, c).border = borda
    ws.column_dimensions["A"].width = 38
    for col in "BCDEFGH":
        ws.column_dimensions[col].width = 12
    ws.column_dimensions["I"].width = 10
    ws.column_dimensions["J"].width = 11
    ws.freeze_panes = "B5"
    ws.page_setup.orientation = "landscape"
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 1
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.print_options.horizontalCentered = True

# ---------------------------------------------------------------- Registro do P.A.R.E.
ws = wb.create_sheet("Registro do P.A.R.E.", 5)
ws.sheet_view.showGridLines = False
titulo(ws, "REGISTRO DO P.A.R.E. · ANTES E DEPOIS",
       "Cada vez que usar o método, anote. Intensidade de 0 (nada) a 10 (o máximo que você já sentiu).", 8)
# placar
ws.merge_cells("A4:B4"); ws.merge_cells("C4:D4"); ws.merge_cells("E4:F4"); ws.merge_cells("G4:H4")
placar = [("A4", "Usos registrados", '=COUNT(F9:F208)'),
          ("C4", "Intensidade média antes", '=IF(COUNT(C9:C208)=0,"",ROUND(AVERAGE(C9:C208),1))'),
          ("E4", "Intensidade média depois", '=IF(COUNT(F9:F208)=0,"",ROUND(AVERAGE(F9:F208),1))'),
          ("G4", "Queda média", '=IF(COUNT(G9:G208)=0,"",ROUND(AVERAGE(G9:G208),1))')]
for addr, rot, frm in placar:
    ws[addr] = rot
    ws[addr].font = f(9, True, "5B6B7A")
    ws[addr].alignment = Alignment(horizontal="center")
    vaddr = addr[0] + "5"
    ws.merge_cells(f"{vaddr}:{chr(ord(addr[0]) + 1)}5")
    ws[vaddr] = frm
    ws[vaddr].font = f(20, True, VERDE)
    ws[vaddr].alignment = Alignment(horizontal="center")
ws.row_dimensions[5].height = 32
ws.merge_cells("A6:H6")
ws["A6"] = "A queda média é o número que mostra, para você mesmo, que o método funciona no seu corpo. Ele cresce com o treino."
ws["A6"].font = f(9, False, "5B6B7A", True)
ws["A6"].alignment = Alignment(horizontal="center")
cab(ws, 8, ["Data", "O que aconteceu (situação)", "Antes (0-10)", "Versão usada",
            "Letra que mais ajudou", "Depois (0-10)", "Queda", "Próximo passo que escolhi (E)"])
dv_n = DataValidation(type="whole", operator="between", formula1="0", formula2="10", allow_blank=True,
                      error="Use um número inteiro de 0 a 10.", errorTitle="Intensidade 0 a 10", showErrorMessage=True)
dv_v = DataValidation(type="list", formula1='"Essencial,Intermediária,Emergencial,Só o P"', allow_blank=True)
dv_l = DataValidation(type="list", formula1='"P · Pare,A · Acalma,R · Renomeia,E · Escolhe"', allow_blank=True)
dv_d = DataValidation(type="date", operator="greaterThan", formula1="36526", allow_blank=True)
for dv in (dv_n, dv_v, dv_l, dv_d):
    ws.add_data_validation(dv)
dv_n.add("C9:C208"); dv_n.add("F9:F208"); dv_v.add("D9:D208"); dv_l.add("E9:E208"); dv_d.add("A9:A208")
for row in range(9, 209):
    ws.cell(row, 7, f'=IF(AND(ISNUMBER(C{row}),ISNUMBER(F{row})),C{row}-F{row},"")')
    for c in range(1, 9):
        cell = ws.cell(row, c)
        cell.border = borda
        cell.font = f(10, c == 7, VERDE if c == 7 else "1F2A36")
        cell.alignment = Alignment(horizontal="left" if c in (2, 8) else "center", vertical="center", wrap_text=c in (2, 8))
        if row % 2 == 0:
            cell.fill = fill(CINZA2)
    ws.cell(row, 1).number_format = "DD/MM/YY"
for col, w in zip("ABCDEFGH", [10, 34, 10, 14, 16, 10, 8, 34]):
    ws.column_dimensions[col].width = w
ws.freeze_panes = "A9"
ws.print_title_rows = "8:8"

# ---------------------------------------------------------------- Painel do mês
ws = wb.create_sheet("Painel do mês", 6)
ws.sheet_view.showGridLines = False
titulo(ws, "PAINEL DO MÊS · AS QUATRO SEMANAS", "Preenche sozinho a partir das abas Semana 1 a 4.", 7)
cab(ws, 4, ["Passo", "Semana 1", "Semana 2", "Semana 3", "Semana 4", "Mês", "Unidade"])
for i, (rot, tipo, res) in enumerate(ITENS):
    row = 5 + i
    src = L0 + i
    a = ws.cell(row, 1, rot)
    a.font = f(10, True, ARDOSIA)
    a.fill = fill(CINZA)
    a.border = borda
    a.alignment = Alignment(indent=1, vertical="center")
    for s in range(1, 5):
        c = ws.cell(row, 1 + s, f"='Semana {s}'!I{src}")
        c.alignment = Alignment(horizontal="center", vertical="center")
        c.border = borda
        c.font = f(10)
    mrng = f"B{row}:E{row}"
    if res == "media":
        mf = f'=IF(COUNT({mrng})=0,"",ROUND(AVERAGE({mrng}),1))'
        un = "média"
    else:
        mf = f'=IF(COUNT({mrng})=0,"",ROUND(AVERAGE({mrng}),1))'
        un = {"soma": "média por semana", "dias": "dias por semana (média)", "usos": "dias por semana (média)"}[res]
    if "litros" in rot:
        un = "L/dia (média)"
    m = ws.cell(row, 6, mf)
    m.font = f(10, True, VERDE)
    m.alignment = Alignment(horizontal="center", vertical="center")
    m.border = borda
    m.fill = fill(CINZA2)
    u = ws.cell(row, 7, un)
    u.font = f(9, False, "5B6B7A", True)
    ws.row_dimensions[row].height = 22
    if tipo == "nota":
        ws.conditional_formatting.add(f"B{row}:F{row}", ColorScaleRule(
            start_type="num", start_value=0, start_color="F2C4BD", mid_type="num", mid_value=5,
            mid_color="FFFFFF", end_type="num", end_value=10, end_color="BFE3D5"))
r0 = 5 + len(ITENS) + 1
ws.merge_cells(start_row=r0, start_column=1, end_row=r0, end_column=5)
pf = ws.cell(r0, 1, "Queda média no Registro do P.A.R.E. (antes − depois)")
for c in range(2, 6):
    ws.cell(r0, c).fill = fill(VERDE)
pf.font = f(10, True, BRANCO); pf.fill = fill(VERDE); pf.alignment = Alignment(indent=1, vertical="center")
ws.cell(r0, 6, "='Registro do P.A.R.E.'!G5").font = f(12, True, VERDE)
ws.cell(r0, 6).alignment = Alignment(horizontal="center")
ws.row_dimensions[r0].height = 24
perg = ["1. Quais 3 passos eu sustentei melhor no mês?",
        "2. Quais 3 passos eu mais deixei de lado?",
        "3. Como a temperatura emocional mudou de uma semana para a outra?",
        "4. Nas semanas de temperatura melhor, que passos estavam mais em dia?",
        "5. O P.A.R.E. está baixando a intensidade? Em quais situações ele ajuda mais?",
        "6. Qual mudança pequena quero levar para o próximo mês?"]
r = r0 + 2
ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=7)
ws.cell(r, 1, "ANÁLISE DO MÊS").font = f(11, True, BRANCO)
for c in range(1, 8):
    ws.cell(r, c).fill = fill(ARDOSIA)
ws.cell(r, 1).alignment = Alignment(indent=1)
r += 1
for p in perg:
    texto(ws, r, p, 7, 10, True, ARDOSIA)
    ws.merge_cells(start_row=r + 1, start_column=1, end_row=r + 1, end_column=7)
    for c in range(1, 8):
        ws.cell(r + 1, c).border = Border(bottom=fino)
    ws.row_dimensions[r + 1].height = 36
    r += 2
ws.column_dimensions["A"].width = 44
for col in "BCDEF":
    ws.column_dimensions[col].width = 11
ws.column_dimensions["G"].width = 22

# ---------------------------------------------------------------- Reflexões
ws = wb.create_sheet("Reflexões semanais")
ws.sheet_view.showGridLines = False
titulo(ws, "REFLEXÕES SEMANAIS", "Para fechar a semana com consciência. Semana de ____/____ a ____/____", 3)
refl = [
    ("1. Quais 3 passos eu sustentei melhor esta semana?", "Os passos em que fui mais constante foram..."),
    ("2. Quais 3 passos eu deixei de lado?", "Os passos que mais ficaram para trás foram..."),
    ("3. Em que dia a temperatura emocional caiu muito? O que aconteceu?", "No dia da queda, estava acontecendo..."),
    ("4. Em que dia a temperatura foi muito boa? O que estava acontecendo?", "No melhor dia, estava acontecendo..."),
    ("5. Qual mudança pequena (1 passo, 1 ajuste) vou tentar na semana que vem?", "Na próxima semana vou focar em..."),
    ("6. Usei o P.A.R.E.? Em que momentos? Se não usei, o que atrapalhou?", "Sobre o P.A.R.E. esta semana..."),
    ("7. O que a temperatura desta semana me ensina sobre a minha vida agora?", "A semana me mostrou que..."),
    ("8. Qual dimensão da vida pede atenção? (Pessoal, Interpessoal, Ocupacional, Material, Recreativa, Existencial)",
     "A dimensão que mais pede cuidado agora é..."),
]
r = 4
for p, dica in refl:
    texto(ws, r, p, 3, 10, True, ARDOSIA, CINZA, 20 if len(p) < 90 else 30)
    texto(ws, r + 1, "Para começar: " + dica, 3, 9, False, "5B6B7A")
    ws.cell(r + 1, 1).font = f(9, False, "5B6B7A", True)
    ws.merge_cells(start_row=r + 2, start_column=1, end_row=r + 2, end_column=3)
    ws.row_dimensions[r + 2].height = 48
    for c in range(1, 4):
        ws.cell(r + 2, c).border = Border(bottom=fino)
    r += 4
ws.column_dimensions["A"].width = 60
ws.column_dimensions["B"].width = 30
ws.column_dimensions["C"].width = 20

# ---------------------------------------------------------------- Referência rápida
ws = wb.create_sheet("Referência rápida")
ws.sheet_view.showGridLines = False
titulo(ws, "REFERÊNCIA RÁPIDA · 11 PASSOS + MÉTODO P.A.R.E.", "Para consultar sem abrir a apostila.", 4)
r = 4
texto(ws, r, "OS 11 PASSOS DO AUTOCUIDADO INTEGRAL", 4, 11, True, ARDOSIA); r += 1
cab(ws, r, ["Passo", "O que é", "Dose mínima", "Dimensão da vida"]); r += 1
passos = [
    ("1. Sono", "Dormir 7 a 9 horas, com qualidade", "Horário regular; telas longe 30-60 min antes", "Pessoal"),
    ("2. Alimentação", "Comida de verdade, em horários regulares", "Menos ultraprocessado; comer com calma", "Pessoal"),
    ("3. Água", "Hidratação ao longo do dia (cerca de 30-35 ml/kg)", "Garrafa por perto; urina clara é o termômetro", "Pessoal"),
    ("4. Força", "Fortalecimento muscular", "2x por semana, 15-20 min já contam", "Pessoal + Recreativa"),
    ("5. Aeróbico", "Caminhada, corrida, dança, bicicleta", "10 min por dia para começar; meta de 3-5x por semana", "Pessoal + Recreativa"),
    ("6. Respirar", "Pausas de respiração lenta", "5 min por dia + micropausas", "Pessoal + Existencial"),
    ("7. Relaxar", "Soltar o corpo com técnica", "5-10 min por dia, em momento calmo", "Pessoal"),
    ("8. Alongar", "Movimentos lentos e amplos", "3 alongamentos por dia", "Pessoal + Recreativa"),
    ("9. Meditar", "Treinar a atenção (mindfulness)", "5-10 min por dia, mesmo horário", "Pessoal + Existencial"),
    ("10. Vínculo", "Relações próximas e regulares", "Mensagem para 2-3 pessoas por semana; um encontro", "Interpessoal + Existencial"),
    ("11. Estudo", "Aprender a vida inteira", "15-20 min de leitura por dia", "Ocupacional + Existencial"),
]
for row in passos:
    for j, v in enumerate(row, 1):
        c = ws.cell(r, j, v)
        c.font = f(10, j == 1, ARDOSIA if j == 1 else "1F2A36")
        c.alignment = Alignment(wrap_text=True, vertical="center", indent=1 if j == 1 else 0)
        c.border = borda
        if r % 2:
            c.fill = fill(CINZA2)
    ws.row_dimensions[r].height = 30
    r += 1
r += 1
texto(ws, r, "O MÉTODO P.A.R.E.", 4, 11, True, ARDOSIA); r += 1
cab(ws, r, ["Letra", "Palavras-chave", "Gesto", "Habilidade que treina (THP)"]); r += 1
pare = [
    ("P", "Pare. Perceba. Pé no chão. Ponta das mãos. Ponta dos pés.", "Pés no chão", "1H Autoconhecimento"),
    ("A", "Acalma. Ativa a respiração. Aterrissa. Põe a mão na mão.", "Mão na mão", "4H Autorregulação emocional"),
    ("R", "Renomeia. Reprograma. Ressignifica. Repensa. Reorienta. Redireciona.", "—", "3H Raciocínio realisticamente otimista"),
    ("E", "Escolhe o próximo passo. Em frente. Em diante.", "Autoabraço", "5H Autocontrole · 9H Resolutividade"),
]
for row in pare:
    for j, v in enumerate(row, 1):
        c = ws.cell(r, j, v)
        c.font = f(10, j == 1, ARDOSIA if j == 1 else "1F2A36")
        c.alignment = Alignment(wrap_text=True, vertical="center", indent=1 if j == 1 else 0)
        c.border = borda
    ws.row_dimensions[r].height = 30
    r += 1
r += 1
texto(ws, r, "AS TRÊS VERSÕES DO TREINO", 4, 11, True, ARDOSIA); r += 1
cab(ws, r, ["Versão", "Duração", "Quando usar", "O que tem"]); r += 1
vers = [
    ("Essencial", "20 a 25 min", "Todo dia, de preferência num horário fixo", "Respiração + corpo + mente, as 4 letras"),
    ("Intermediária", "15 min", "Quando sentir que está piorando, antes ou depois de um momento difícil", "As 3 partes, condensadas"),
    ("Emergencial", "3 a 5 min", "Em crise aguda, com contato com a realidade preservado", "O núcleo mínimo das 4 letras"),
]
for row in vers:
    for j, v in enumerate(row, 1):
        c = ws.cell(r, j, v)
        c.font = f(10, j == 1, ARDOSIA if j == 1 else "1F2A36")
        c.alignment = Alignment(wrap_text=True, vertical="center", indent=1 if j == 1 else 0)
        c.border = borda
    ws.row_dimensions[r].height = 30
    r += 1
r += 1
texto(ws, r, "QUANDO BUSCAR AJUDA AGORA", 4, 11, True, BRANCO, VERDE); r += 1
cab(ws, r, ["Recurso", "Contato", "Quando", ""], VERDE); r += 1
ajuda = [
    ("CVV · Centro de Valorização da Vida", "188 · 24 horas, gratuito, sigiloso", "Sofrimento intenso, pensamento de se machucar", ""),
    ("SAMU", "192", "Emergência médica ou crise psiquiátrica com risco", ""),
    ("CAPS", "O mais perto da sua casa", "Atendimento público e gratuito de saúde mental", ""),
    ("UPA / pronto-socorro", "O mais perto", "Crise aguda com risco imediato", ""),
    ("Bombeiros", "193", "Tentativa em curso", ""),
]
for row in ajuda:
    for j, v in enumerate(row, 1):
        c = ws.cell(r, j, v)
        c.font = f(10, j == 1, "1F2A36")
        c.alignment = Alignment(wrap_text=True, vertical="center", indent=1 if j == 1 else 0)
        c.border = borda
    ws.row_dimensions[r].height = 26
    r += 1
r += 1
texto(ws, r, "O P.A.R.E. não é para surto (psicótico, maníaco, dissociativo grave) nem para crise suicida ativa. "
      "Nesses casos, procure ajuda imediata.", 4, 9, False, "5B6B7A", None, 28)
ws.column_dimensions["A"].width = 30
ws.column_dimensions["B"].width = 40
ws.column_dimensions["C"].width = 42
ws.column_dimensions["D"].width = 30

for w in wb.worksheets:
    w.page_setup.paperSize = w.PAPERSIZE_A4
    if not w.title.startswith("Semana"):
        w.page_setup.orientation = "landscape" if w.title.startswith("Registro") else "portrait"
        w.page_setup.fitToWidth = 1
        w.page_setup.fitToHeight = 0
        w.sheet_properties.pageSetUpPr.fitToPage = True
        w.print_options.horizontalCentered = True

wb.active = 1
wb.save(sys.argv[1])
print("ok", sys.argv[1])
