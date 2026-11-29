# Levando para o Estúdio

O Estúdio do Pedro roda no computador (`node estudio/server.mjs`, porta 4321) e junta pesquisa, roteiro, pedido de vídeo, render e métricas. Os ambientes `naturezaemcura` e `naturezapsi` já têm voz, limites e paleta próprios em `estudio/meta.json`, e esses textos entram sozinhos em todo pedido à IA do Estúdio. As regras compactas do método (etiquetas, fase com a sua estrutura, intenção, premissas e regras da casa) também entram, a partir de `estudio/marcas/metodo-<ambiente>.md`.

A tela "Como funciona" do próprio Estúdio explica cada tela em detalhe.

## Do quadro da Hannah para as telas

| Coluna do quadro | No Estúdio | O que o mentor entrega |
|---|---|---|
| Intenção de Comando | Ainda não tem tela própria. Hoje vive nas referências desta skill, no caderno `estudio/mentoria/<ambiente>.md` e nas regras do ambiente | Atualizar o caderno quando algo mudar |
| 0 · Tempestade | **Referências** (o que funciona no nicho), **Analisar vídeo** (desmontar um reel que funcionou e gerar ideias), Criar roteiro → "Planejar a semana" | Lista de ideias já com porta, fase, intenção e semente |
| 1 · Descarregar | Conversa com o mentor (aqui) ou o botão IA | Perguntas de observação ativa; anotar respostas no cartão |
| 2 · Estruturar | **Criar roteiro**: Assunto e Briefing | O cartão preenchido vira o assunto + o briefing (formato, objetivo = fase, público = balde e temperatura) |
| 3 · Lapidar | Criar roteiro: Ganchos, Roteiro, Auditoria, Ajustes (botão IA com o roteiro aberto) | Escolher gancho (direto, indireto ou filtro), revisar com o checklist de premissas e as regras da casa |
| 4 · Gravar | **Criar** → Roteiro (teleprompter) e Voz (takes) | Roteiro em tópicos ou integral, lista de planos e fotos permitidas |
| 5 · Editar | **Criar** (estilo, efeitos, som, quadros-chave, imagens) → **Pedidos enviados** → **Ensaio e render** | Pedido coerente com a paleta do ambiente; textos de tela curtos e legíveis no celular |
| 6 · Postar | **Painel** e **Cronograma** (agendar), depois **Analytics** | Legenda, CTA da fase, registro no caderno |

## Dicas de uso

- Ao abrir um roteiro novo, escolha o **ambiente certo** e escreva no assunto quem fala ("na voz da Thaís") e a fase ("descoberta, sem CTA de venda"). A IA do Estúdio respeita isso.
- Um assunto bem escrito para o Estúdio tem: o tema, a urgência oculta, quem fala, a fase da mandala, a intenção (líder, produto, movimento) e a semente. Exemplo: "Respirar para dormir: por que a cabeça acelera na hora de deitar. Na voz do Allan. Descoberta, sem pedir compra. Intenção: produto. Semente: o ritual de 15 minutos."
- **Planejar a semana** (em Criar roteiro) já abre com o público, os pilares e a cadência de cada perfil (1 carrossel + 1 post + 1 reel no quadro), lidos de `ambientes.<id>.semana` em `estudio/meta.json`. Cada peça vira um rascunho de roteiro.
- Carrossel ensina a tese, post do feed desdobra por outro ângulo, reel é a Thaís ou o Allan na câmera, no quadro. Na Natureza Psi, o reel é o *Descomplicando a saúde mental*; na Natureza em Cura, o *PICS com ciência*.
- Peças de venda (convite da aula gratuita, mensagens do desafio, página, vídeo de vendas) ainda não têm gerador próprio no Estúdio. O mentor escreve aqui e, quando a peça vira vídeo ou arte, leva pelo **Criar**.
- Para analisar resultado: Analytics dá os números; o mentor cruza com a fase e a intenção marcadas no caderno e diz o que repetir.

## O que ainda vai virar tela (proposta da fase 1, aguardando decisões)

Telas de Intenção de Comando e de Produto e Oferta por ambiente, quadro de ideias com as colunas da Hannah, tempestade com urgências ocultas, gerador de peças de venda, campanhas no Cronograma, painel com estrela-guia e etiquetas em toda peça. Até lá, esta skill e o caderno fazem esse papel.
