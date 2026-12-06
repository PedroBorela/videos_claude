# Campo azul (id `campo`)

Segue o carrossel do @agenciasetup (instagram.com/p/DgayhbfHCJ0). Molde: `molde.html`.
Estado em 02/12/2026: só a **capa** existe, aguardando aprovação. Slides internos ainda não têm molde.

## Fontes
| Papel | Fonte | De onde | Uso na capa |
|---|---|---|---|
| Apoio / interface | Sofia Pro 300 e 700 | Adobe Fonts `sofia-pro` | frase 54 px, perfil 32 px, "arrasta" 34 px |
| Palavra de ênfase | IvyPresto Headline itálica | Adobe Fonts `ivypresto-headline` | 76 px, #FFC23A, elipse desenhada à mão |
| Manchete | Obviously Compressed 800 | Adobe Fonts `obviously-compressed` | 392 px de altura de tinta, brilho branco, desfoque na ponta direita |
| Capitular gigante | Great Vibes + traço de 7 px | Google Fonts | #FFB412, encostada na haste da 1ª letra |
| Destaque script curto | Style Script | Google Fonts | para o último slide; CTA de compartilhar ou salvar, nunca "comenta PALAVRA" |
| Nota manuscrita | Nothing You Could Do | Google Fonts | 36 px, girada -7°, sublinhada |

Kits: `https://use.typekit.net/xos8uza.css` e `https://use.typekit.net/pwv8rqd.css`. Precisa de internet para montar;
o `carrossel-codex.mjs` espera as fontes com `--virtual-time-budget=15000`.

## Camadas (1080×1350, cartão 1012×1282, canto 46)
1. paisagem fotográfica (`fundo`) · 2. degradê azul no céu · 3. luz atrás do título
4. grade fina, losango, círculos e réguas · 5. cabeçalho, frase, nota
6. manchete + capitular · 7. borboleta desfocada (atrás) · 8. herói com sombra
9. tufo de vegetação · 10. papoulas e margarida desfocadas (3–12 px) cortadas pelo canto
11. "arrasta pro lado", trama, grão, borda

## Regras que a capa ensinou
- O herói só **encosta** na base da manchete (~15 px). Mais que isso e a letra some (virou "AIOR").
- Evitar Ç e acentos baixos na manchete: o herói cobre a cedilha.
- Frase de cima curta (até ~24 letras), senão bate na nota manuscrita.
- A palavra sem a capitular precisa continuar legível ("V" + "ALOR").
- `<img decoding="sync">`, senão o print sai com faixa preta.

## Prompts das peças
Os textos que geraram a capa estão em `estudio/carrosseis-ia/letra-preco-7c1a2b/projeto.json` (`assets`);
o acabamento comum está em `estilo.json` (`visualAssets`). Recortes: um objeto por imagem, sem texto legível.
O ChatGPT às vezes entrega o recorte já transparente; o `tools/recortar.py` detecta e só apara.
