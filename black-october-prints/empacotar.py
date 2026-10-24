from pathlib import Path
from PIL import Image
import json, re, zipfile

p = Path(__file__).parent
dest = p / 'entrega'
dest.mkdir(exist_ok=True)
request = Path('C:/Users/pbore/.codex/attachments/c2e8e66a-8e34-4afe-a2bc-d8d10be404ac/Texto colado.txt').read_text(encoding='utf-8-sig')
links = dict(re.findall(r'(?m)^(\d{2}) — .*?\[(https://[^\]]+)\]', request))
rows = []
def add(file, vehicle, date, text, translated, url=None, note=''):
    im = Image.open(p / file).convert('RGB')
    native = im.size
    if im.width < 1600:
        im = im.resize((1600, round(im.height * 1600 / im.width)), Image.Resampling.LANCZOS)
    im.save(dest / file)
    rows.append(dict(arquivo=file, link=url or links[file[:2]], veiculo=vehicle, data=date,
                     texto=text, traduzido=translated, dimensoes_originais=f'{native[0]} × {native[1]}',
                     dimensoes_png=f'{im.width} × {im.height}', observacao=note))

add('01_404media_manchete.png','404 Media','22/10/2026',
    'A inteligência artificial está mudando tudo no mundo da pirataria informática. Ninguém sabe o que acontecerá a seguir. | JASON KOEBLER · 22 DE OUTUBRO DE 2026 ÀS 10H23 | \'Outubro Negro\': As vulnerabilidades do PHP e uma série de outros ataques e bugs deixaram os especialistas em segurança cibernética em pânico e sem saber o que acontecerá a seguir.', 'Sim — Google Tradutor, Português (Brasil)')
add('01_404media_trecho.png','404 Media','22/10/2026',
    'Após a descoberta das vulnerabilidades do PHP2Shell, alguns especialistas em segurança da informação começaram a chamar o evento de "Outubro Negro", destacando o fato de que a Agência de Segurança Nacional ( NSA) , o Primeiro-Ministro do Japão e diversos governos ao redor do mundo ordenaram que as pessoas corrigissem imediatamente as vulnerabilidades em seus sites e serviços, e que retirassem do ar os serviços que não pudessem ser corrigidos. O 4chan , diversos serviços da Wikimedia e o Archive.org foram temporariamente desativados para que pudessem ser atualizados.', 'Sim — Google Tradutor, Português (Brasil)')
add('02_stateofthefuture_manchete.png','State of the Future / Substack','23/10/2026',
    'Outubro Negro | Estado do Futuro: Relatório de 23 de outubro de 2026 | LAWRENCE LUNDY-BRYAN | 11 HORAS ATRÁS', 'Sim — Google Tradutor, Português (Brasil)')
add('02_stateofthefuture_trecho.png','State of the Future / Substack','23/10/2026',
    'RESUMO DAS ÚLTIMAS 48 HORAS (a lista que está circulando. Verifiquei todos os 27: 24 são reais, abrangem três semanas, não 48 horas, e apenas o Cairn é uma IA que realizou a invasão):', 'Sim — Google Tradutor, Português (Brasil)')
add('03_aljazeera_manchete.png','Al Jazeera / Reuters','22/10/2026',
    'Líderes mundiais alertam para falhas de segurança encontradas na linguagem de programação PHP. | A inteligência artificial foi usada para identificar duas vulnerabilidades na linguagem de programação PHP, utilizada por mais de 70% dos sites.', 'Sim — Google Tradutor, Português (Brasil)', note='Autor e data ficam depois da imagem principal e não entram neste recorte contínuo da manchete.')
add('03_aljazeera_trecho.png','Al Jazeera / Reuters','22/10/2026',
    'A inteligência artificial foi usada para identificar duas vulnerabilidades na linguagem de programação PHP, utilizada por mais de 70% dos sites.', 'Sim — Google Tradutor, Português (Brasil)')
add('04_jornaldebrasilia_manchete.png','Jornal de Brasília / Folhapress','22/10/2026',
    'Falha faz governos e tribunais no Brasil suspenderem sistemas em meio a milhões de tentativas de invasão | Empresa de segurança cibernética relatou milhões de tentativas de invasão ao redor do mundo após a divulgação das vulnerabilidades | Redação Jornal de Brasília | 22/10/2026 14h39', 'Não')
add('04_jornaldebrasilia_trecho.png','Jornal de Brasília / Folhapress','22/10/2026',
    '“A indisponibilidade temporária do serviço está relacionada a uma vulnerabilidade recente identificada no próprio PHP. Como consequência, qualquer aplicação que dependa e seja executada em ambiente/servidor PHP é potencialmente afetada por essa fragilidade”, disse a Anatel (Agência Nacional de Telecomunicações) em nota. A agência não informou uma previsão para a retomada do serviço.', 'Não', note='Não há um único parágrafo com Anatel e TRFs juntos. O parágrafo do TRF1 está no arquivo extra.')
add('04_jornaldebrasilia_trecho_trf1.png','Jornal de Brasília / Folhapress','22/10/2026',
    'O TRF-1 (Tribunal Regional Federal da 1ª Região) suspendeu o acesso externo ao SEI na quarta-feira, sem sinalizar quando a situação será normalizada. “A medida tem caráter preventivo e visa resguardar a segurança do sistema e a integridade das informações institucionais, até que as vulnerabilidades identificadas sejam devidamente avaliadas e corrigidas”, afirmou o TRF1.', 'Não', note='Recorte extra, separado do parágrafo da Anatel. Não houve montagem de parágrafos.')
add('05_canaltech_manchete.png','Canaltech','21/10/2026',
    'Home › Notícias › Tudo sobre Segurança | Falhas no PHP chegam ao Brasil e fazem Anatel e tribunais suspenderem sistemas | Por Marcelo Fischer | 21/10/2026 às 15:48 | Prefira o CT no Google', 'Não')
add('05_canaltech_trecho.png','Canaltech','21/10/2026',
    '"O caso não se trata de uma falha ou vulnerabilidade inerente ao SEI. A indisponibilidade temporária do serviço está relacionada a uma vulnerabilidade recente identificada no próprio PHP", explicou a agência.', 'Não')
add('06_theregister_manchete.png','The Register','22/10/2026',
    'Um bug de gravidade máxima no GitLab permite a execução remota de código ao longo de 12 anos de versões. | O fornecedor "recomenda fortemente" a atualização para uma versão corrigida "o mais rápido possível". | Jessica Lyons EDITOR DE SEGURANÇA CIBERNÉTICA | Publicado Qui 22 Out 2026 // 17:36 UTC | Dê preferência a nós no Google', 'Sim — Google Tradutor, Português (Brasil)')
add('06_theregister_trecho.png','The Register','22/10/2026',
    'A vulnerabilidade de estouro de inteiro, rastreada como CVE-2026-110264 , afeta a compilação de expressões regulares no GitLab Community Edition (CE) e Enterprise Edition (EE), incluindo versões que remontam ao GitLab 7.0, lançado em junho de 2014.', 'Sim — Google Tradutor, Português (Brasil)')
add('08_nodejs_manchete.png','Node.js — blog oficial','21/10/2026',
    'Quarta-feira, 21 de outubro de 2026 - Comunicados de segurança | O Projeto Node.js', 'Sim — Google Tradutor, Português (Brasil)')
add('08_nodejs_trecho.png','Node.js — blog oficial','21/10/2026',
    '• Node.js v22.23.4\n• Node.js v24.22.1\n• Node.js v26.12.1', 'Sim — página no Google Tradutor; nomes das versões permanecem iguais')
add('09_securityweek_manchete.png','SecurityWeek','20/10/2026',
    'Plataforma de IA Cairn é usada indevidamente para invadir mais de 100 organizações. | Pelo menos três agentes maliciosos têm abusado do Cairn para obter acesso persistente e cometer roubo financeiro. | Por Ionut Arghire | 20 de outubro de 2026 (8h47, horário do leste dos EUA)', 'Sim — Google Tradutor, Português (Brasil)')
add('09_securityweek_trecho.png','SecurityWeek','20/10/2026',
    'Embora a Norforge não tenha divulgado o nome de nenhuma das vítimas, a Reuters informa que esse grupo de ameaças cibernéticas invadiu os sistemas de mais de 100 empresas, incluindo a fabricante de equipamentos John Deere, com sede nos EUA, e a empresa de eletrodomésticos SharkNinja.', 'Sim — Google Tradutor, Português (Brasil)')
add('10_helpnetsecurity_manchete.png','Help Net Security','23/10/2026',
    'Sinisa Markovic , Editor-chefe, Help Net Security | 23 de outubro de 2026 | Compartilhar | Vazamento de dados da Capcom expõe 11,7 milhões de registros de contas', 'Sim — Google Tradutor, Português (Brasil)')
add('10_helpnetsecurity_trecho.png','Help Net Security','23/10/2026',
    'Segundo o comunicado da Capcom, os atacantes obtiveram acesso a 11.774.247 registros em todo o mundo, contendo endereços de e-mail, juntamente com dados do sistema sobre cada conta, incluindo a data de criação, o horário do último login, o número de logins e o endereço IP usado para o login mais recente.', 'Sim — Google Tradutor, Português (Brasil)')
add('11_convergenciadigital_manchete.png','Convergência Digital','01/10/2026',
    'Hackers usaram 520 transferências PIX para roubar R$ 53,1 milhões no BRB | Recursos eram do sistema BRBJUS, operado pelo Banco de Brasília, de contas judiciais do Tribunal de Justiça da Bahia. Banco acusa certificado digital externo como responsável pelo desvio do dinheiro. | Ana Paula Lobo | 1 de outubro de 2026 | 1 minuto de leitura', 'Não')
add('11_convergenciadigital_trecho.png','Convergência Digital','01/10/2026',
    'O sistema BRBJUS, operado pelo BRB, foi alvo de 520 transferências Pix indevidas que retiraram R$ 53,1 milhões de contas judiciais do Tribunal de Justiça da Bahia (TJBA). As informações são do Bastidor.', 'Não')

term_links = re.findall(r'\[(https://[^\]]+)\]', request[request.index('MONTAGEM DO TERMO (efeito:'):])
term_links = list(dict.fromkeys(term_links))
terms = [
 ('T01_404media.png','404 Media','22/10/2026', 'AI Is Changing Everything About Hacking. No One Knows What Happens Next | JASON KOEBLER · OCT 22, 2026 AT 10:23 AM | \'Black October:\' The PHP vulnerabilities and a series of other hacks and bugs have cybersecurity experts freaking out and unsure what happens next.',0),
 ('T03_stateofai.png','State of AI','Data não incluída no recorte', '"The Most Serious 48 Hours in Cybersecurity History": Inside Black October, and the AI Behind It',2),
 ('T05_latentspace.png','Latent Space','23/10/2026', 'Black October',4),
 ('T06_worthview.png','Worthview','23/10/2026', 'Black October 2026: Major Cybersecurity Vulnerabilities and Incidents Reported So Far',5),
 ('T07_stateofthefuture.png','State of the Future / Substack','23/10/2026', 'Black October | State of the Future: Dispatch 23rd October 2026 | LAWRENCE LUNDY-BRYAN | 11 HOURS AGO',6),
 ('T09_sify.png','Sify','23/10/2026', 'Not everything on the Black October list is connected, and some claims still need to be verified. But the PHP flaws, the GitLab vulnerability, the LiteLLM supply-chain attack and the eMudhra certificate crisis have all landed in the same month, leaving security teams with a growing list of problems to deal with.',8),
 ('T11_yourstory.png','YourStory','23/10/2026','Black October: AI hacking fears rise globally after PHP flaws',10),
 ('T12_forcasterrestres.png','Forças Terrestres','22/10/2026','‘Black October’: falhas críticas e vazamentos mobilizam empresas e autoridades de cibersegurança',11)
]
for file,vehicle,date,text,idx in terms:
    add(file,vehicle,date,text,'Não — idioma original',term_links[idx], 'O termo Black October aparece inteiro neste recorte.')

intro = '''# Capturas reais — Black October

29 PNGs: 20 recortes principais, um recorte extra do TRF1 e oito faixas originais para a montagem.

As imagens vieram de capturas reais do navegador. Não houve recriação de páginas, correção da tradução, marcação nem colagem de matérias. As traduções foram feitas pelo Google Tradutor com Português (Brasil) selecionado. Os arquivos de origem do navegador eram JPEG; foram recortados e convertidos para PNG.

**Resolução:** todos os PNGs desta pasta têm largura mínima de 1600 px. Vários recortes foram ampliados com reamostragem a partir de capturas mais estreitas. Isso não acrescenta detalhe nativo; a tabela informa as dimensões originais. Portanto, o requisito de resolução nativa de 1600 px não foi atendido em todos os recortes.

**Pendência 07:** StepSecurity abriu e o título correspondeu, mas a página foi renderizada em tema escuro. Não alterei suas cores. Os recortes escuros não foram incluídos nesta entrega.

**Item 04:** a matéria não reúne Anatel e TRFs no mesmo parágrafo. O arquivo padrão de trecho contém a nota da Anatel; o arquivo `04_jornaldebrasilia_trecho_trf1.png` contém o parágrafo do TRF1, separadamente.

**Montagem:** todos os oito arquivos T incluídos contêm o termo Black October. SecurityToday foi acessível, mas ficou em fundo escuro e não entrou. Yahoo, SecurityBoulevard, Exchange4media e CNBC não puderam ser validados pela ferramenta de leitura utilizada. Axios abriu, mas não foi capturado para a montagem e a presença do termo não foi confirmada. Isso não equivale a afirmar que o termo esteja ausente nessas páginas.

As reservas 12–15 tiveram tentativa de abertura para leitura, mas não foram capturadas. Não foram usadas para substituir as fontes principais.

Na coluna de texto, ` | ` separa título, subtítulo, autoria, data e outros rótulos textuais, sem representar um caractere inserido na imagem. Ícones gráficos não são transcritos. A quebra de linhas visual não é reproduzida na tabela.

'''
headers = ['arquivo','link','veiculo','data','texto','traduzido','dimensoes_originais','dimensoes_png','observacao']
def esc(s):
    return str(s).replace('|','&#124;').replace('\n','<br>')
table = '| ' + ' | '.join(headers) + ' |\n|' + '|'.join(['---']*len(headers)) + '|\n'
for row in rows:
    table += '| ' + ' | '.join(esc(row[h]) for h in headers) + ' |\n'
(dest/'tabela-das-capturas.md').write_text(intro+table,encoding='utf-8')
(dest/'tabela-das-capturas.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')
with zipfile.ZipFile(p/'black-october-capturas.zip','w',zipfile.ZIP_DEFLATED) as z:
    for f in sorted(dest.iterdir()):
        z.write(f,f.name)
print(f'{len(rows)} imagens empacotadas em {p / "black-october-capturas.zip"}')
