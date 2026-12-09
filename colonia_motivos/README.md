# Colônia de Férias · 5 motivos (opção B: "O relatório de tempo de tela")

Reels 1080×1920, 60 fps, cerca de 58 s. Roteiro em `ROTEIRO.md`.

Abre num relatório frio de tempo de tela ("6h47… por dia"). A tela vira um celular no mundo de verdade, e a cada motivo
o placar desce até 0h00 enquanto as fotos da colônia saem da tela. Depois vêm a oferta (já começou, ainda dá tempo,
14 a 18/dez, diária avulsa, preços, a partir de 4 anos), "em janeiro tem mais", o WhatsApp e a assinatura.

## Comandos

```
node render.mjs                  # trilha + loudness (-14 LUFS) + render completo → out/colonia_motivos.mp4
node render.mjs --sheet          # folha de contato (um quadro por batida)
node render.mjs --stills=6.5,20  # quadros soltos
node render.mjs --range=12-20    # só um trecho
node render.mjs --serve          # prévia no navegador (/?play)
```

`fotos` → `../natureza_fotos` e `node_modules` → `../colonia_ferias/node_modules` são links locais. Fotos e áudio não vão para o repositório.

## Tempo: tudo segue a fala

`falas.json` guarda, para cada frase do roteiro (`tools/frases.json`), o início, o fim e o instante de cada palavra.
`film.js` e `score.mjs` marcam cada entrada por frase e palavra, por exemplo `Wd(8, 'catorze')`. Nenhum segundo está fixo
no código: se a voz muda, o vídeo e a trilha se realinham sozinhos.

## Voz provisória (atual): Vibi

Vozes ElevenLabs (modelo `eleven_v3`) pela API da Vibi, configuradas em `tools/vibi.py`:
- Thaís: "Livia - Warm, Expressive and Calm".
- Mãe: "Juliana Barbieri - Expressive and Warm", mais grave e de outra pessoa.

Cada frase tem um `tom` (etiqueta de emoção do v3, que não é falada), por exemplo:
- `[serious]` no relatório;
- `[worried]`, `[shocked]` e `[anxious]` na mãe;
- `[proudly]` no "fui eu que fiz".

```
python3 -I tools/narrar.py --vibi       # → voz/voz_edit.wav + voz/palavras.json (transcrição)
python3 -I tools/alinhar.py             # → falas.json
python3 -I tools/abertura.py --vibi 2   # → voz/voz_a2.wav + falas_a2.json
```

A chave vai no cabeçalho `xi-api-key`. Na nuvem, o proxy injeta a chave salva no ambiente; no seu computador, exporte
`VIBI_API_KEY`. Cada fala gerada fica em `voz/vibi_cache/`, então rodar de novo não gasta crédito. Mudar um texto ou
um tom gera só aquela fala.

Para trocar de voz, mude o `voice_id` em `VOZES` (`tools/vibi.py`).

Sem internet, a voz Kokoro continua disponível: `--modelo DIR` no lugar de `--vibi`.

## Trocar pela voz da Thaís

1. Ela lê o roteiro de `tools/frases.json` (campo `falada`). Se mudar alguma palavra, ajuste o texto ali.
2. `python3 -I tools/preparar_voz.py caminho/da/gravacao.m4a`
   Limpa o áudio, encurta as pausas longas, grava `voz/voz_edit.wav` e transcreve para `voz/palavras.json`.
3. `python3 -I tools/alinhar.py` regrava `falas.json`.
4. `python3 -I tools/gerar_estudio.py` atualiza os trechos do Estúdio.
5. `node render.mjs` faz o render completo com a voz nova.

## Estúdio

`estudio.json` tem 88 controles: textos, preços, datas, notificações e cores. O render injeta os mesmos valores.
Para mudar um texto, altere-o no Estúdio e renderize só o trecho indicado.

## Aberturas alternativas (com a mãe)

**Escolhida: abertura 2.** A mãe aparece ilustrada (`maeIlustrada` em film.js), com cabelo em mechas, sardas, brincos de folha
e blusa estampada. A sequência:

1. Ela olha o celular: "Quantas horas os meus filhos já mexeram no celular hoje, nessas férias?".
2. Vista dela: no app Família, os contadores dos dois filhos sobem.
3. Reação, com as mãos na cabeça: "Seis horas?! Não é possível!".
4. Preocupada, com o dedo no queixo e o celular mostrando 6h47: "O que eu vou fazer para que eles saiam das telas?".
5. A Thaís responde, e essa fala substitui a frase 2: "Que tal trocar as telas por cinco coisas que nenhuma tela entrega
   nessas férias?". Depois o filme segue do motivo 1.

A abertura 1 (mãe e filho na sala) continua disponível para comparação.

```
python3 -I tools/abertura.py --vibi 2          # → voz/voz_a2.wav e falas_a2.json (vozes provisórias)
ABERTURA=2 node render.mjs --range=0-16        # só a abertura → out/trecho_a2_0-16.mp4
ABERTURA=2 node render.mjs                     # filme inteiro → out/colonia_motivos_a2.mp4
```

As falas da abertura são marcadas por nome (m1, m2, m3 = mãe; t1 = Thaís na abertura 1). Uma fala numerada substitui a frase
do filme com o mesmo número; na abertura 2 é a frase 2. Com as gravações reais, troque as falas em `tools/abertura.py`
pelo áudio gravado e use o mesmo alinhamento.
