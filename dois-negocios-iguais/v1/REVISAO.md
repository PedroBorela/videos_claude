# Revisão do vídeo

Pedido: Dois negócios iguais. Qual você chamaria? · 30 s · 1080×1920 · 30 fps.

## Folha de contato

`out/contact.png`: 23 quadros, um por beat de montagem e eventos de voz/SFX. Inspecionada antes do render completo. Cenas recriadas em código, sem inserir os PNGs dos quadros no filme.

| Critério | Primeira revisão | Após correções |
|---|---:|---:|
| Gancho nos primeiros 2 s | 8 | 8.5 |
| Leitura no celular | 6 | 8.5 |
| Qualidade do movimento | 7 | 8 |
| Variedade | 8 | 8.5 |
| Fidelidade ao pedido/marca | 8 | 8.5 |
| Sincronia de som | 8 | 8.5 |

Notas são avaliação editorial do agente, não métricas automáticas.

Três correções prioritárias: (1) interface de comparação trazida à frente do vidro, (2) produto/preço em tinta escura e legendas com fonte local carregada, (3) afastamento de câmera e CTA sem sobreposição dos recortes. A órbita foi mantida fora das manchetes.

## Verificação técnica

- `out/render-check.json`: nenhum erro de execução/asset; seek fora de ordem retorna os mesmos pixels.
- `out/audio-report.json`: duas passagens de loudnorm; −14,0 LUFS integrado, pico −1,0 dBFS, 48 kHz estéreo.
- Mesma caixa de som e R$ 99 nos dois negócios; a diferença é apresentação e contato.
- Preservados os seis takes originais. O take 6 é CTA: texto de apresentação pessoal aparece visualmente no fechamento. Não houve TTS nem aceleração da voz.
- `trilha: sem` prevalece sobre o efeito de trilha listado no preset. Apenas VO, SFX selecionados e um curto clique sintetizado com padrão seeded reaproveitado.
- Saída: H.264 high, yuv420p, CRF 16, AAC 256 kbps, faststart.
- `estudio.json`: textos, cores, legendas e intensidade de movimento editáveis; render injeta os controles do Estúdio.
- HyperFrames CLI indisponível (npm ENOTFOUND/ENOTCACHED). Usado o contrato nativo solicitado em CLAUDE.md: window.seek(t) e node render.mjs.

## Export final

Conferido por ffprobe e decode integral com ffmpeg: 900 quadros, 30.000000 s, 1080×1920, H.264 / yuv420p, 30/1 fps, áudio aac. Veja out/delivery-check.json.

Summary:

  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -25.2 LUFS

  Loudness range:
    LRA:         4.6 LU
    Threshold: -35.4 LUFS
    LRA low:   -18.2 LUFS
    LRA high:  -13.6 LUFS

  True peak:
    Peak:       -1.0 dBFS

