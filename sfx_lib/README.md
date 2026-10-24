# sfx_lib

Efeitos sonoros reutilizáveis entre projetos: 62 sons de 7 packs.
A lista completa, agrupada por categoria e com "onde usar", está no **[CATALOGO.md](CATALOGO.md)**.

## Uso no Python (make_audio.py)

```python
import sys; sys.path.insert(0, r'C:/projetos_dev/videos_claude/sfx_lib')
import sfx
add('sfx', beat - sfx.hit('basscrack'), sfx.load('basscrack').mean(0), g=0.6)
sfx.names('riser')          # categorias: impact whoosh riser glitch ui texture foley sting
sfx.info('gears')['uso']    # onde usar, pack, criador, link
```

## Arquivos

| arquivo | o que é |
|---|---|
| `packs.json` | **fonte única**: cada pack (reel), cada som, corte, categoria, onde usar |
| `split_all.py` | gera `sounds/*.wav`, `sounds/manifest.json` e `CATALOGO.md` a partir do `packs.json` |
| `segment.py` | acha os sons dentro de um reel novo (corta nos silêncios, gera painel de espectrogramas) |
| `sfx.py` | loader para os mixers numpy |
| `ref/<id>/` | áudio do reel original (`reel_audio.wav`, de onde o `split_all.py` corta) e `caption.txt`. Os vídeos foram apagados depois da extração. |

O mod `estudio` lê `sounds/manifest.json` (aba Sons), então categoria e uso aparecem lá também.

## Adicionar um pack novo

1. Baixar o reel em `ref/<id>/` (o mesmo fluxo do navegador: fechar o login, dar play, pegar as URLs DASH de áudio e vídeo).
2. `python -I sfx_lib/segment.py sfx_lib/ref/<id>/reel_audio.wav painel.png` e olhar o painel + os frames para ler os nomes.
3. Adicionar o pack no `packs.json` (nomes únicos, `cat`, `cut`, `uso`).
4. `python -I sfx_lib/split_all.py`.

## Qualidade e direitos

- O Instagram entrega áudio HE-AAC de 14 a 70 kb/s, então os agudos acima de ~11 kHz soam lo-fi. Todo pack oferece os originais por DM: quando chegarem, troque o WAV em `sounds/` mantendo o nome.
- Os direitos são de cada criador (ver `packs.json`). Alguns dizem "royalty-free" ou "free", mas isso vale para o arquivo que eles mandam, não para o ripado.
- O Pedro liberou os sons do @ediitsan para a própria marca. Para trabalho de cliente, confirme a licença ou sintetize (padrão do `CLAUDE.md`).
- `logo_sting` é a vinheta do próprio criador: use só como referência.
