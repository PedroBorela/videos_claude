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

## Voz provisória (atual)

Voz feminina sintética (Kokoro, `pf_dora`, pt-BR):

```
python3 -I tools/narrar.py --modelo DIR   # → voz/voz_edit.wav
python3 -I tools/alinhar.py               # → falas.json (a partir de voz/palavras.json)
```

`voz/palavras.json` vem da transcrição com faster-whisper, a mesma da etapa 2 de `tools/preparar_voz.py`.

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

Há duas versões do início, para comparar. Nas duas, a cena "Agora imagina…" e todo o resto continuam iguais:

1. **Mãe e filho.** Na sala, à noite, a mãe diz: "Filho, sai da tela do celular! Você já tá no celular há quanto tempo?".
   Ela pega o celular do filho e a cena passa para a vista dela: o tempo de tela sobe e ela grita "Seis horas?!".
2. **Só a mãe.** Ela confere no próprio celular, num app de família: "Quantas horas os meus filhos já mexeram no celular hoje?".
   Os contadores dos dois filhos sobem. Ela reage com "Seis horas?! Não é possível!" e toca no filho para abrir o relatório.

Nas duas, a Thaís fecha com "Você não quer que isso aconteça com o seu filho / com você, né?". Por enquanto as vozes são
sintéticas: a mãe usa uma mistura de vozes mais aguda, e a Thaís, pf_dora.

```
python3 -I tools/abertura.py --modelo DIR      # → voz/voz_a1.wav, voz/voz_a2.wav, falas_a1.json, falas_a2.json
ABERTURA=1 node render.mjs --range=0-14.6      # → out/trecho_a1_0-14.6.mp4 (só a abertura)
ABERTURA=2 node render.mjs                     # → out/colonia_motivos_a2.mp4 (filme inteiro)
```

As falas da abertura são marcadas por nome (m1, m2 = mãe; t1 = Thaís). As do filme mantêm o número original.
Com as gravações reais, troque as falas em `tools/abertura.py` pelo áudio gravado e use o mesmo alinhamento.
