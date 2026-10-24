# A pergunta que reorganizou as páginas de um site

Carrossel de oito slides estáticos, em 1080 × 1350 (4:5).

- `out/slide-01.png` a `out/slide-08.png`: publicar nessa ordem.
- `out/LEGENDA.txt`: legenda do pedido, preservada.
- `out/contact.png`: visão geral para revisão.
- `index.html`: composição editável em HTML/CSS/SVG. Os quadros de referência foram recriados em código; suas imagens não entram nos slides.
- `estudio.json`: controles de títulos, textos de apoio e cor no Estúdio.

Renderizar a partir da raiz do repositório: `node pergunta_site/render.mjs`.
Requer Chrome no caminho definido no renderizador e o puppeteer-core já instalado em `gsap_carrossel`.
`window.seek(0)` a `window.seek(7)` exibem os oito slides no Estúdio.

Fonte do pedido: `estudio/pedidos/2026-10-21-a-pergunta-que-reorganizou-as-paginas-de-um-site/PEDIDO.md`.

## Revisão visual

Conferidos os oito slides na folha de contato e as dimensões das imagens exportadas.
Gancho: 9/10. Leitura em celular: 8/10. Variedade: 8/10. Fidelidade às referências e à marca: 8/10. Encadeamento do conteúdo: 9/10.
Movimento e sincronização de som não se aplicam ao carrossel estático.
O mapa do slide 7 é um esquema conceitual, sem dados ou resultados de cliente inventados.
