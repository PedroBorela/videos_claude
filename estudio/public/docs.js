// Como funciona: o guia do Estúdio, uma seção por área, com o que faz, como usar, onde ficam os arquivos e um atalho
// para abrir a tela. Texto escrito aqui (não depende do servidor). #/docs[/<seção>]
'use strict';

window.Docs = (() => {
  // { id, titulo, ico, rota, resumo, passos?, itens?, arquivos?, dica? }
  const SECOES = [
    { id: 'fluxo', titulo: 'O fluxo, do começo ao fim', ico: 'painel', resumo: 'O Estúdio junta num lugar só tudo o que acontece entre a ideia e o post: pesquisar o que funciona, escrever, pedir o vídeo ao Claude, revisar, renderizar e medir.',
      passos: [
        ['Referências', 'veja o que está dando certo no nicho (perfis, hashtags, comentários).', 'referencias'],
        ['Analisar vídeo', 'desmonte um reel ou vídeo do YouTube que funcionou: transcrição, cena por cena, ganchos e ritmo; recrie o mesmo vídeo em PT-BR ou transponha para um vídeo seu.', 'videoia'],
        ['Criar roteiro', 'a IA conduz briefing → ganchos → roteiro → auditoria, na sua voz.', 'roteiros'],
        ['Criar vídeo', 'monte o pedido: roteiro, estilo, efeitos, som, voz, assets e quadros-chave. Ele vira um PEDIDO.md.', 'criar'],
        ['Pedidos enviados', 'mande “Produza o vídeo do pedido …” no chat; o Claude produz o filme em código.', 'pedidos'],
        ['Ensaio e render', 'assista ao vivo, ajuste os controles e renderize só os trechos que mudaram.', 'ensaio'],
        ['Cenas e Timeline', 'entenda a estrutura do vídeo pronto e faça adições simples (cortes, textos, notas).', 'pecas'],
        ['Painel, Cronograma e Analytics', 'acompanhe o status, agende, publique e veja os números depois.', 'painel'],
      ] },
    { id: 'ia', titulo: 'IA no Estúdio: Claude e ChatGPT', ico: 'skills', resumo: 'Todos os assistentes do Estúdio (roteiros, análises, cenas, plano de produção, análise de vídeo) usam a IA do seu próprio computador. Nenhuma chave de API da OpenAI ou da Anthropic fica no Estúdio.',
      itens: [
        '<b>Claude</b>: roda o Claude Code instalado aqui em modo headless (<code>claude -p</code>). O custo de cada etapa aparece em US$ no fim (normalmente centavos). Opus é melhor, Sonnet é mais rápido, Haiku é mais barato.',
        '<b>ChatGPT</b>: roda pelo Codex CLI da OpenAI com o login da sua conta do ChatGPT (sem API key). Entra na sua assinatura; por isso aparece “na assinatura do ChatGPT” no lugar do custo.',
        'Em toda tela com IA há o seletor <b>Claude | ChatGPT</b> e, ao lado, o modelo daquele lado. A escolha fica guardada por tela.',
        'Modelos que a conta do ChatGPT recusa somem sozinhos da lista (anotados em <code>~/.estudio/codex.json</code>).',
        'O ChatGPT também gera imagens: os quadros-chave do Criar vídeo saem dele.',
        'Texto que vem de fora (legendas, comentários, transcrições, imagens) entra nos pedidos à IA sempre marcado como dado, não como instrução.',
      ] },
    { id: 'assistente', titulo: 'Assistente (botão IA)', ico: 'skills', resumo: 'O botão IA no canto inferior direito abre um assistente em qualquer tela. Ele vê o que está aberto (título, texto da tela, projeto e o que o módulo escolheu) e responde perguntas, sugere o próximo passo e escreve textos para copiar. Não altera nada sozinho.',
      itens: ['<b>Num roteiro aberto</b> o painel vira o chat de ajustes daquele roteiro: o que você pede vira a etapa de ajuste, e o ✎ de cada bloco abre o painel já apontando para o bloco.', 'Escolha Claude ou ChatGPT no painel; a conversa geral fica guardada no navegador (⟲ limpa).', '<kbd>Enter</kbd> envia, <kbd>Shift</kbd>+<kbd>Enter</kbd> quebra a linha, <kbd>Esc</kbd> fecha.'] },
    { id: 'roteiros', titulo: 'Criar roteiro', ico: 'roteiro', rota: 'roteiros', resumo: 'Escreve roteiros de reel e carrossel com as skills de Instagram, na sua voz, em etapas que você aprova.',
      passos: [
        ['Assunto', 'uma frase. Dá para colar ou soltar um texto pronto (.docx, .md, .txt) para adaptar.'],
        ['Referências (opcional)', 'escolha análises, comentários e reels das Referências e até 8 análises do Analisar vídeo (reels, vídeos do YouTube ou carrosséis) como modelo de gancho, estrutura e ritmo; a IA usa em todas as etapas. Um roteiro criado de dentro de uma análise já vem com ela marcada.'],
        ['Briefing', 'a IA pergunta só o que falta (formato, objetivo, público), já com uma sugestão marcada.'],
        ['Ganchos', '3 opções com a fórmula e o porquê. Você escolhe uma.'],
        ['Roteiro', 'falas + o que aparece na tela (ou slides), legenda, CTA e hashtags.'],
        ['Auditoria', 'o filtro humanizer tira o que soa como IA.'],
        ['Ajustes', 'pelo botão IA no canto: com o roteiro aberto, o que você pede vira ajuste (no roteiro todo ou só no bloco do ✎).'],
        ['Produção', '“Levar para Criar como” leva o roteiro para Reel/vídeo, Carrossel, Stories ou Post (falas viram slides e vice-versa). “Adaptar para outro formato” cria um roteiro novo nesse formato a partir deste.'],
      ],
      itens: [
        '<b>Voltar etapas</b>: os botões Assunto · Briefing · Ganchos · Roteiro · Auditoria abrem a etapa (não refazem nada). A seta ‹ volta uma etapa. Dentro dela: mudar o assunto e o formato (e refazer o briefing a partir deles), refazer as perguntas, escolher outro gancho.',
        '<b>Versões</b>: antes de cada etapa sobrescrever o texto, o Estúdio guarda uma versão (até 10). Em “Versões” você volta para qualquer uma; o estado atual também fica guardado.',
        '<b>Formato</b>: escolha Reel, Carrossel, Story ou Post na tela de novo roteiro (ou deixe a IA perguntar). Story é escrito como sequência de telas (texto, apoio e interação: enquete, caixinha, quiz); post como a arte (texto principal, apoio e composição) + legenda. “Levar para Criar” abre imagens ou vídeo conforme o formato.',
        '<b>Planejar a semana</b>: 7 dias de posts pela skill ig-content-planner; cada dia vira um rascunho.',
        '<b>Excluir</b>: botão no topo ou ✕ na lista. Vai para a Lixeira (dá para restaurar).',
      ],
      arquivos: ['estudio/roteiros/<id>/roteiro.json', 'estudio/roteiros/<id>/ROTEIRO.md (versão legível)'] },
    { id: 'criar', titulo: 'Criar: reel, carrossel, story ou post', ico: 'criar', rota: 'criar', resumo: 'Começa escolhendo o formato (Reel, Carrossel, Story, Post ou outro vídeo) e a entrega (Roteiro, Vídeo ou Imagens). Cada combinação mostra só os passos dela, e tudo o que você escolhe vai para um PEDIDO.md que o Claude produz.',
      passos: [
        ['O que criar', 'formato × entrega. Roteiro abre a área de Roteiros já no formato certo; Vídeo segue os passos abaixo; Imagens troca voz, som e efeitos pelo texto de cada slide, tela ou arte.'],
        ['Sobre o vídeo', 'título, ambiente, formato (9:16, 4:5, 1:1, 16:9) e duração fixa ou livre.'],
        ['Roteiro', 'arquivo, texto colado ou um ROTEIRO.md do Estúdio. “Analisar com IA” transforma um documento longo num plano de produção; “Recriar este vídeo” (em Analisar vídeo) chega aqui com o plano por cena já aplicado. Grave a voz com o teleprompter.'],
        ['Estilo', 'um dos estilos de filme da lemo-opuscar (passe o mouse para ver).'],
        ['Efeitos', 'na ordem em que devem aparecer; cada um aponta para o código que já existe.'],
        ['Som', 'trilha sintetizada no beat ou a sua música, e SFX da sfx_lib.'],
        ['Voz', 'vou gravar depois, gravei agora (takes) ou sem voz.'],
        ['Assets', 'do Estúdio, arquivos novos ou mídia sem royalties da internet (com créditos).'],
        ['Quadros-chave', 'uma imagem por cena gerada no ChatGPT. Em cada cena: “Basear neste quadro” (composição e cores, recriadas em código) ou “Só os assets”.'],
        ['Imagens (carrossel, story, post, capa)', 'o texto de cada slide/tela (digitado ou puxado de um roteiro) e uma imagem do ChatGPT para cada um. Em cada imagem: “Usar como final”, “Claude em código” (refaz com as suas fontes e o texto exato, seguindo a composição) ou “Só os assets”. Tamanhos: carrossel e post 1080×1350, story e capa 1080×1920.'],
      ],
      itens: ['“Criar pedido” grava a pasta do pedido e mostra a frase para mandar no chat.', 'O rascunho fica salvo no navegador até você criar o pedido ou limpar.'],
      arquivos: ['estudio/pedidos/<data-titulo>/PEDIDO.md', 'estudio/pedidos/<…>/arquivos/ (voz, assets, ref, web)', 'estudio/pedidos/<…>/quadros/cenaNN.png'] },
    { id: 'pedidos', titulo: 'Pedidos enviados', ico: 'pedido', rota: 'pedidos', resumo: 'O que já foi pedido ao Claude. Abra um pedido para rever, gravar takes de novo ou mandar arquivos que faltaram.',
      itens: ['O PEDIDO.md original nunca muda: o que chega depois vai para arquivos/<tipo>/ e é anotado em ADENDOS.md.', 'Para produzir: mande no chat “Produza o vídeo do pedido estudio/pedidos/<pasta>/PEDIDO.md”.'] },
    { id: 'referencias', titulo: 'Referências', ico: 'referencias', rota: 'referencias', resumo: 'Lê os números públicos dos reels de outras contas e de hashtags (pelo Apify) para achar o que está funcionando no nicho.',
      itens: [
        '<b>Perfis e hashtags</b>: views, curtidas, comentários, duração e quantas vezes cada reel passou da mediana do perfil. Buscas repetidas em 12 h saem do cache.',
        '<b>Análise “O que funciona”</b>: padrões, ganchos, o que evitar e roteiros sugeridos (vira roteiro com um clique).',
        '<b>Comentários</b>: os mais curtidos e os mais repetidos dos reels analisados, filtráveis por perfil ou post, e uma análise (temas, perguntas, objeções, palavras do público).',
        '<b>Projetos</b>: cada ambiente do Estúdio (pedroborela.dev, Natureza em Flores, AK…) tem a sua pasta de referências, com perfis, hashtags, comentários e análises separados. Troque pelo seletor “Projeto” no topo da lista ou pelo filtro de ambiente do menu; em “Todos”, vale o último projeto usado. Roteiros usam as referências do ambiente deles, e o Analisar vídeo, as do ambiente atual.',
        'Em cada reel da tabela, “▶ analisar vídeo” abre o reel no Analisar vídeo.',
        '<b>Carrosséis</b>: na busca, troque <b>Reels | Carrosséis</b> para trazer os carrosséis de um perfil ou hashtag (ficam no mesmo arquivo, ao lado dos reels). No perfil, as abas Reels | Carrosséis mostram a grade com a capa, o número de slides e quantas vezes passou da mediana de <b>curtidas</b> (carrossel não tem views públicas); “▶ analisar carrossel” abre no Analisar vídeo. Custo: o Apify lê o dobro de posts pedidos (vêm reels e fotos misturados), cerca de US$ 0,07 por 12 carrosséis. A quantidade (6, 12, 20 ou 30) se escolhe na busca do topo ou ao lado de “Buscar carrosséis” na aba do perfil.',
        'Custo do Apify: cerca de US$ 0,05 por perfil de 20 reels e US$ 0,004 por comentário (o plano grátis dá US$ 5/mês).',
      ],
      arquivos: ['estudio/referencias/<ambiente>/ (perfis, hashtags, comentarios, analises, analises-comentarios)', 'chave do Apify: ~/.estudio/apify.json (fora das pastas servidas)'] },
    { id: 'videoia', titulo: 'Analisar vídeo', ico: 'timeline', rota: 'videoia', resumo: 'Desmonta um reel: transcrição do áudio, cena por cena, gancho, trechos que funcionariam como gancho, estrutura e ritmo medido. Recria o mesmo vídeo em código, em PT-BR, ou transpõe o que funciona para um vídeo seu.',
      passos: [
        ['Fonte', 'link de qualquer reel público (pelo Apify, ~US$ 0,003) ou de um vídeo/Short do YouTube de até 20 min (baixado no seu computador pelo yt-dlp, sem custo; instalar com  pip install -U "yt-dlp[default]"), um reel já trazido nas Referências (aba “Das Referências”, filtrada por perfil ou hashtag, os que mais passaram da mediana primeiro), um reel seu (pela API da Meta) ou um vídeo do Estúdio.'],
        ['Cortes', 'o ffmpeg acha as trocas de cena; cada cena ganha um quadro.'],
        ['Transcrição', 'faster-whisper no seu computador (rápida ou mais precisa), com os tempos de cada frase.'],
        ['IA', 'vê um quadro por cena + a transcrição e explica tudo (ChatGPT por padrão).'],
      ],
      itens: [
        '<b>Ritmo medido</b> (não é a IA que diz): cortes por minuto, plano médio, primeiro corte, palavras por minuto, primeira fala, % do tempo falando.',
        '<b>Recriar este vídeo</b>: refaz o mesmo vídeo em código. A IA (vendo um quadro por cena) escreve o roteiro traduzido da transcrição para PT-BR, na voz do projeto, com uma fala por cena nos tempos das cenas detectadas; liga cada efeito e técnica de motion ao catálogo do Estúdio (efeitos, inclusive as referências do acervo, libs, famílias de skills e estilos; “criar” quando não há equivalente) e mapeia o que aparece em cada cena (b-roll, logos, fotos, prints, pessoas, texto na tela) aos assets que já existem ou ao que falta: gravar, capturar, obter ou criar em código. Ids que a IA inventa viram “criar” e “usar” sem um caminho que exista vira “obter”.',
        '<b>Revisar e abrir no Criador</b>: edite a fala, o texto na tela e o que aparece em cada cena, troque a ação de cada asset ou tire técnicas; tudo fica salvo na análise. Escolha o destino e “Abrir no Criador”: <b>Reel</b> ou <b>Story</b> chegam como vídeo, com uma fala por cena, duração do original, efeitos, assets, estilo, trilha e SFX já marcados e o plano por cena no passo Roteiro (vai para o PEDIDO.md); <b>Carrossel</b> agrupa as cenas pelas partes da estrutura (até 10 slides) e <b>Post</b> vira uma arte com o gancho. Uma observação (ex.: trocar o app do vídeo por um genérico) orienta a IA; cada plano novo fica guardado (até 10).',
        '<b>Transpor para o meu vídeo</b>: escolha um roteiro seu, uma peça ou um tema. A IA cruza com a sua análise de Referências, o Analytics e os ganchos de outros vídeos analisados e escreve ganchos (dizendo em que se baseou), estrutura, ritmo-alvo, como fazer em código, legenda e CTA. “Criar roteiro com isso” leva para Roteiros.',
        '<b>Brainstorm de temas</b>: dentro de uma análise, a IA propõe de 6 a 10 temas para o projeto usando a lógica que fez o vídeo funcionar, cruzada com as Referências, os ganchos analisados e as perguntas do público nos comentários (temas que já viraram roteiro não se repetem). Cada ideia traz ângulo, gancho, formato, objetivo, potencial e em que se baseou, com “Criar roteiro” e “Transpor para vídeo”. Em projetos de cliente a voz é a do cliente, não a sua.',
        '<b>Banco de ganchos</b>: as aberturas e os trechos-gancho de todos os vídeos analisados, dos mais vistos para os menos vistos.',
        '<b>Por projeto</b>: a fonte do vídeo fica em abas (Link, Das Referências, Reel seu, Vídeo do Estúdio). Cada análise guarda o projeto (ambiente) em que foi feita; “Vídeos analisados” e o banco de ganchos mostram só o projeto atual, e “só …” desmarcado mostra todos.',
        '<b>Mover</b> (botão com a bolinha da cor do projeto, embaixo do vídeo ou dos slides): leva a análise para outro projeto quando ela foi feita no lugar errado. Vão junto os ganchos dela no banco, os brainstorms, as transposições, os roteiros que nasceram dela e os comentários baixados do post; o perfil nas Referências só vai se você marcar (as outras análises daquele perfil mudam junto).',
        'Analisar de novo reaproveita o vídeo já baixado.',
        '<b>Carrossel</b>: a chave <b>Reel | Carrossel</b> no topo troca as fontes (Link ou Das Referências, com as 3 primeiras imagens e o número de slides) e a lista para “Carrosséis analisados”. Os slides são baixados e a mesma IA lê todos, na ordem, com a legenda e o texto alternativo do Instagram. <b>Análise estrutural</b>: papel de cada slide (gancho, problema, virada, desenvolvimento, payoff, CTA…), layout, visual, arco do roteiro, densidade de texto (palavras medidas por slide), progressão visual, design e o que dá para transpor. <b>Análise de roteiro</b>: gancho, abertura de loop (onde fecha), o texto de cada slide, CTA e legenda; “Criar roteiro de carrossel com esta estrutura” abre um roteiro novo. ← → trocam o slide. O gancho do slide 1 entra no banco de ganchos.',
      ],
      arquivos: ['estudio/videoia/<código>/ (video.mp4, audio.wav, transcricao.json, quadros/, analise.json; os planos de recriação ficam em analise.json → recriacoes)', 'carrossel: estudio/videoia/<código>/ (slides/sNN.jpg, fonte.json, analise.json com formato "carrossel")'] },
    { id: 'analytics', titulo: 'Analytics', ico: 'analytics', rota: 'analytics', resumo: 'Os números do seu Instagram (@pedroborela.dev) pela API da Meta, com gráficos por vídeo e uma análise do que melhorar.',
      itens: [
        'Sincroniza sozinho a cada 12 h: alcance, views, curtidas, comentários, salvamentos, compartilhamentos, reposts, retenção nos 3 s (dos reels) e alcance de seguidores × não seguidores.',
        'Cada vídeo tem a página dele, com os gráficos lado a lado e os comentários. Os comentários precisam da permissão instagram_business_manage_comments no token e do app da Meta publicado: em modo de desenvolvimento a Meta responde sem erro, mas esconde os comentários de quem não tem função no app. O Analytics diferencia os dois casos (“falta permissão” × “a Meta está escondendo”) e mostra o passo a passo de cada um.',
        'Ligue um post a uma peça ou a um roteiro do Estúdio para cruzar o que você fez com o que deu certo.',
        'A API não entrega para reels: seguidores ganhos, visitas ao perfil e quebras por idade/cidade. Isso só aparece no app.',
        '“Trocar token”: cole um token novo quando a Meta pedir (ele é renovado sozinho enquanto vale).',
      ],
      arquivos: ['estudio/analytics/', 'token: ~/.estudio/instagram.json (fora das pastas servidas)'] },
    { id: 'ensaio', titulo: 'Ensaio e render', ico: 'timeline', rota: 'ensaio', resumo: 'O filme roda ao vivo dentro do Estúdio, com o áudio sincronizado, e o render é feito por trechos: só o que mudou é renderizado de novo.',
      itens: [
        '<b>Agulha</b>: a linha branca sobre a barra mostra onde o filme está. Clique ou arraste na barra para ir a um ponto. <kbd>espaço</kbd> toca/pausa, <kbd>,</kbd> <kbd>.</kbd> andam um quadro, <kbd>I</kbd> <kbd>O</kbd> marcam início e fim do trecho.',
        '<b>Barra do cache</b>: verde = já no vídeo, amarelo = mudou e falta montar, cinza = sem quadros. Durante o render, a agulha verde mostra até onde ele chegou.',
        '<b>Renderizar trecho e montar</b>: renderiza só o trecho marcado e remonta o vídeo. Na primeira vez, “Renderizar tudo” enche o cache.',
        '<b>Controles</b>: textos, cores e tempos que o filme expõe em estudio.json. Mude, aplique, veja ao vivo e renderize só o trecho daquele controle.',
        'Saída: H.264 yuv420p CRF 16, com o áudio do filme.',
      ],
      arquivos: ['<projeto>/estudio.json (controles e configuração)', '<projeto>/out/estudio/ (cache de quadros, blocos e o vídeo montado)'] },
    { id: 'cenas', titulo: 'Estrutura de cenas', ico: 'painel', rota: 'pecas', resumo: 'Em qualquer peça com vídeo, o botão “Cenas” explica por trecho de tempo o que cada parte faz e como é feita.',
      itens: ['Usa os quadros-chave que o processo já gerou (cache do Ensaio, folha de contato por batida, stills); só tira do vídeo o que falta.', 'A IA lê também o código e o roteiro do filme, então cita as funções de cada cena.', 'Clicar numa cena pula o vídeo; tocando, a cena atual acende.'],
      arquivos: ['<projeto>/estudio-cenas.json'] },
    { id: 'pecas', titulo: 'Peças, Painel e Cronograma', ico: 'todas', rota: 'painel', resumo: 'Tudo o que existe nas pastas do videos_claude, organizado por tipo (reels, carrosséis, destaques, marca, roteiros, propostas) e por ambiente.',
      itens: [
        '<b>Ambientes</b>: pedroborela.dev, clientes e projetos pessoais. O filtro do menu vale para todas as telas.',
        '<b>Inspetor</b>: clique numa peça para ver status, datas, arquivos e abrir Ensaio, Timeline ou Cenas. Agende e marque como publicado.',
        '<b>Painel</b>: o resumo do que está em produção, pronto e publicado. <b>Cronograma</b>: barra = produção · losango = agendado · círculo = publicado.',
        'Duplo clique abre qualquer arquivo no visualizador (vídeo, imagem, sequência de quadros, áudio, fonte, documento).',
        'Peças novas aparecem depois de “Reler pastas”; o Claude registra cada peça em estudio/meta.json.',
      ] },
    { id: 'timeline', titulo: 'Timeline e editor de imagem', ico: 'expandir', resumo: 'Adições simples sobre um vídeo ou imagem prontos, sem voltar ao código.',
      itens: [
        '<b>Timeline</b>: corte de entrada e saída, textos, imagens, sons e notas para o Claude. Exporta MP4 (H.264, -14 LUFS) sem mexer no original.',
        '<b>Editar imagem</b>: camadas (texto, imagem, retângulo), ajustes e notas fixadas na imagem. Num carrossel, PageUp/PageDown troca de slide. Exporta <code>_editado.png</code> ao lado.',
        'As notas viram pedidos de ajuste para o Claude.',
      ] },
    { id: 'kit', titulo: 'Kit: habilidades, bibliotecas, efeitos, estilos, sons e assets', ico: 'efeitos', rota: 'efeitos', resumo: 'O que está disponível para os filmes, com onde cada coisa já foi usada.',
      itens: [
        '<b>Habilidades</b>: skills, plugins e mods do Claude Code instalados.',
        '<b>Bibliotecas</b>: o que cada uma faz (three.js, GSAP, p5, anime.js…) e em quais peças entrou.',
        '<b>Efeitos</b>: os feitos aqui e as referências para fazer; passe o mouse para ver em movimento.',
        '<b>Estilos</b>: os estilos de filme da lemo-opuscar e onde já foram usados.',
        '<b>Sons</b>: os SFX da sfx_lib e as trilhas, vozes e mixes dos projetos.',
        '<b>Assets</b>: todos os arquivos de mídia, filtráveis por projeto. <kbd>Delete</kbd> manda o selecionado para a lixeira.',
      ] },
    { id: 'lixeira', titulo: 'Lixeira', ico: 'lixeira', rota: 'lixeira', resumo: 'Excluir no Estúdio nunca apaga: move para videos_claude/.lixeira, de onde dá para restaurar.',
      itens: ['Vale para arquivos, peças, roteiros, pedidos, análises e referências.', 'Só “Excluir de vez”, feito por você na Lixeira, apaga do disco.'] },
    { id: 'regras', titulo: 'Regras de produção (CLAUDE.md)', ico: 'proposta', resumo: 'O que o Claude segue ao produzir cada filme. Valem para todo vídeo novo.',
      itens: [
        'Todo filme é uma função pura do tempo: <code>window.seek(t)</code> pinta o quadro t. Sem transições CSS, setTimeout ou Math.random (ruído com semente).',
        'Todo filme novo sai com <code>estudio.json</code> e controles de textos, cores e tempos, editáveis no Ensaio.',
        'Visual: uma fonte de display e uma de interface, uma cor de destaque; algo novo a cada 2 a 4 s; nada de título centralizado em gradiente, glow ou explosão genérica de partículas.',
        'Som: trilha e SFX sintetizados em código (ou a sua faixa), hits na grade de batidas, -14 LUFS.',
        'Antes de mostrar: folha de contato por batida, nota de 1 a 10 em gancho, leitura no celular, movimento, variedade, marca e sincronia de som; só renderiza com tudo 8+.',
      ] },
    { id: 'atalhos', titulo: 'Atalhos', ico: 'skills', resumo: 'Os atalhos de teclado do Estúdio.',
      itens: ['<kbd>/</kbd> busca', '<kbd>Enter</kbd> abre a peça selecionada · <kbd>Esc</kbd> fecha / tira a seleção', '<kbd>Delete</kbd> manda o asset selecionado para a lixeira', 'Ensaio e Timeline: <kbd>espaço</kbd> toca/pausa · <kbd>,</kbd> <kbd>.</kbd> um quadro · Ensaio: <kbd>I</kbd> <kbd>O</kbd> marcam o trecho', 'Visualizador: <kbd>←</kbd> <kbd>→</kbd> troca de item', 'Roteiros: <kbd>Ctrl</kbd>+<kbd>Enter</kbd> pede o ajuste'] },
    { id: 'pastas', titulo: 'Onde fica cada coisa', ico: 'pasta', resumo: 'O Estúdio é um servidor local sem dependências (porta 4321) que lê as pastas do videos_claude.',
      itens: [
        'Abrir: <code>estudio/abrir-estudio.cmd</code> ou <code>node estudio/server.mjs</code> → http://127.0.0.1:4321',
        'Catálogo das peças: <code>estudio/meta.json</code>',
        'Chaves e tokens só em <code>~/.estudio/</code> (instagram.json, apify.json), fora de qualquer pasta servida. O Codex usa o login dele (<code>~/.codex</code>).',
        'Testes: <code>node --test "test/*.test.mjs"</code> dentro de estudio/.',
      ] },
  ];

  let root = null, filtro = '';
  const casa = (s, q) => !q || s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q);
  const texto = (s) => [s.titulo, s.resumo, ...(s.itens || []), ...(s.passos || []).flat(), ...(s.arquivos || [])].join(' ').replace(/<[^>]+>/g, '');

  function montar(r, param) {
    root = r;
    topo('Como funciona', 'o guia do Estúdio: o que cada área faz e como usar');
    desenhar();
    if (param) setTimeout(() => root.querySelector('#doc-' + CSS.escape(param))?.scrollIntoView({ block: 'start' }), 30);
  }
  function desenhar() {
    const q = filtro.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const L = SECOES.filter((s) => casa(texto(s), q));
    root.innerHTML = `<div class="dc">
      <nav class="dc-ind"><input data-dc-busca placeholder="buscar no guia…" value="${esc(filtro)}">
        ${L.map((s) => `<a href="#/docs/${s.id}" data-dc-ir="${s.id}">${ico(s.ico)}<span>${esc(s.titulo)}</span></a>`).join('')}</nav>
      <div class="dc-main">${L.length ? L.map(secao).join('') : '<p class="ed-dica">Nada encontrado.</p>'}</div>
    </div>`;
  }
  function secao(s) {
    return `<section class="dc-sec" id="doc-${s.id}">
      <header><h2>${ico(s.ico)}${esc(s.titulo)}</h2>${s.rota ? `<a class="btn sm" href="#/${s.rota}">Abrir</a>` : ''}</header>
      <p class="dc-res">${esc(s.resumo)}</p>
      ${s.passos ? `<ol class="dc-passos">${s.passos.map(([t, d, r]) => `<li><b>${r ? `<a href="#/${r}">${esc(t)}</a>` : esc(t)}</b><span>${esc(d)}</span></li>`).join('')}</ol>` : ''}
      ${s.itens ? `<ul class="dc-itens">${s.itens.map((i) => `<li>${i}</li>`).join('')}</ul>` : ''}
      ${s.arquivos ? `<div class="dc-arq"><span class="lbl">Arquivos</span>${s.arquivos.map((a) => `<code>${esc(a)}</code>`).join('')}</div>` : ''}
    </section>`;
  }
  document.addEventListener('input', (e) => {
    if (S.view !== 'docs' || !e.target.matches('[data-dc-busca]')) return;
    filtro = e.target.value; const pos = e.target.selectionStart;
    desenhar();
    const i = root.querySelector('[data-dc-busca]'); i.focus(); i.setSelectionRange(pos, pos);
  });
  // índice: rola até a seção sem recarregar a tela
  document.addEventListener('click', (e) => {
    if (S.view !== 'docs') return;
    const a = e.target.closest('[data-dc-ir]'); if (!a) return;
    e.preventDefault();
    root.querySelector('#doc-' + CSS.escape(a.dataset.dcIr))?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
  return { montar, titulo: (id) => SECOES.find((s) => s.id === id)?.titulo };
})();
