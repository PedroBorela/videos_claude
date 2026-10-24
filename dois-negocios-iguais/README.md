# Dois negócios iguais. Qual você chamaria? (v2)

Filme do pedido `estudio/pedidos/2026-10-21-dois-negocios-iguais-qual-voce-chamaria/PEDIDO.md` + `ADENDOS.md`.
Refeito do zero depois que a v1 foi reprovada (a v1 está guardada em `v1/`).

- Vídeo: `out/dois-negocios-iguais.mp4` · 1080×1920 · 30 fps · ~27 s (a duração segue a voz cortada).
- Folha de contato: `out/contact.png` (um quadro por evento da voz). Revisão: `REVISAO.md`.
- Controles do Estúdio: `estudio.json` (textos, preço, mensagem, nome, @, linha da marca, cores, legendas, movimento, atraso do fechamento).

## O que mudou na v2

- **Voz**: take 6 novo do adendo (`voz_…_021040.webm`, apresentação do Pedro). `voz.py` corta silêncio por energia
  nas bordas e dentro dos takes e emenda os seis com respiros curtos: 27,7 s de takes → 23,9 s de voz, sem vazios entre falas.
- **Fundos animados**: shader (domínio deformado + mapa de gradiente) sobre as imagens enviadas, um por cena,
  oscilando entre dois tons de rosa/violeta. Halftone, borrão verde, mancha preta, gradiente verde, holográfico, cacos de vidro.
- **B-roll**: celular na mão rolando um site bagunçado (tela recortada, UI ao vivo), computador como vitrine, teclado com um site montando.
- **Modelos 3D (models.js)**: caixa de som com tecido tricotado (normal map), tampas de borracha com radiador passivo, botões e alça costurada; fachadas gêmeas com toldo listrado e vitrine iluminada; notebook com tela viva (site bagunçado com pop-ups / site limpo de onde a caixa sai da tela); etiquetas de preço penduradas. Câmera em perspectiva, sombras reais e reflexo de estúdio (RoomEnvironment).
- **Fechamento**: apresenta a marca (nome + @pedroborela.dev do início ao fim da cena 6, blob de vidro do site, linha "dev full-stack · sites para negócios"). Sem CTA de comentário: o Pedro pediu no Criador de roteiros ("não quero cta de comentar site, apresente minha marca").
- **Transições**: whip, glitch de TV, íris lima, papel rasgado; flash nos cortes de b-roll.
- **Som**: 78 SFX (38 sons da `sfx_lib`) presos às palavras da voz + sub sintetizado nos cortes. Sem trilha (campo Som do pedido).

## Rodar

```powershell
python voz.py            # voz cortada + timing.json (só se trocar takes)
node audio.mjs           # mixagem -14 LUFS + beats.json
node render.mjs --sheet  # folha de contato
node render.mjs          # vídeo final
node register.mjs        # cadastro em estudio/meta.json + CREDITS.md
```

`prep_v2.py` gera os recortes (mão, computador, TV, teclado) e os rabiscos lima a partir dos anexos.
Em alterações futuras, renderize só o trecho afetado no Ensaio (render por trechos), como manda o CLAUDE.md.
