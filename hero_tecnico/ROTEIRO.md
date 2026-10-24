# Roteiro: "Como funciona a bolha do meu portfólio" (Reel 9:16, ~60 s)

É o vídeo que o "Comece aqui" promete ("o próximo vídeo mostra como eu fiz") e cai no pilar "efeitos explicados com
o código". Tudo o que a narração diz foi conferido no código real:
`portfolio_pedroborela/portfolio-pedroborela/portfolio-ThreeJS/src/components/three/GlassBlob.jsx`.

O tom é de explicação pra colega: diz o que é, mostra o trecho de código e passa pro próximo.

| # | Tempo | NARRAÇÃO (você fala) | NA TELA |
|---|-------|----------------------|---------|
| 1 | 0–5 s | **"Essa bolha de vidro do meu portfólio é uma esfera do Three.js. Vou te mostrar como ela funciona, em quatro partes."** | Gravação do hero com a bolha ondulando e o mouse passando. Legenda: `pedroborela.dev · React Three Fiber`. Quatro marcadores pequenos (`1 forma · 2 mouse · 3 vidro · 4 celular`). |
| 2 | 5–15 s | **"Primeiro, a forma. É uma esfera com 128 divisões. A cada frame, cada vértice é empurrado pra fora ou pra dentro por uma soma de senos, e é isso que faz ela ondular."** | A bolha vira wireframe (malha visível). Pontos destacados se movendo. Código ao lado: `const k = 1 + a * (sin(x·1.6 + t·1.1) · sin(y·1.9 + t·0.8) + 0.6·sin(z·2.3 + t·1.4 + x))` |
| 3 | 15–23 s | **"Como os vértices mudam, as normais também precisam ser recalculadas a cada frame. Senão a luz continua batendo como se a esfera estivesse lisa."** | Tela dividida: à esquerda sem recalcular as normais (luz "chapada"), à direita com o recálculo. Rótulo `updateNormals()`. |
| 4 | 23–30 s | **"Segundo, o mouse. Quanto mais ele chega perto do centro, maior fica a amplitude das ondas. A mudança é suavizada, então ela reage sem dar tranco."** | Cursor se aproximando do centro e um medidor de amplitude subindo devagar. Código: `amp += (target - amp) * 0.04` |
| 5 | 30–40 s | **"Terceiro, o vidro. É o MeshTransmissionMaterial, do drei: refração, um pouco de aberração cromática e iridescência. O reflexo vem de um mapa HDR de uma praça em Berlim."** | Close na borda da bolha mostrando a refração. Lista curta dos parâmetros: `ior 1.5 · thickness 1.8 · chromaticAberration 0.04 · iridescence 1`. Miniatura do HDR (Potsdamer Platz). |
| 6 | 40–45 s | **"A entrada é do GSAP: a escala vai de zero a um com um ease elástico de pouco mais de dois segundos."** | A bolha "nascendo" com o elástico, repetida duas vezes. Código: `gsap.to(pop, { v: 1, duration: 2.2, ease: 'elastic.out(1,0.45)' })` |
| 7 | 45–55 s | **"Quarto, o celular. No iPhone, o Safari pode derrubar o WebGL por falta de memória. Então no celular a esfera usa um quarto dos vértices, a resolução cai, e a cena para de renderizar quando sai da tela."** | Celular com o site aberto. Três itens entrando um por fala: `128 → 64 divisões` · `DPR até 1.5` · `IntersectionObserver: pausa fora da tela`. |
| 8 | 55–60 s | **"Se quiser o componente inteiro, comenta 3D que eu te mando."** | A bolha inteira de novo, o código do componente rolando por trás e `comenta 3D · @borelacoding`. |

**Texto corrido (pra ler gravando):**

> Essa bolha de vidro do meu portfólio é uma esfera do Three.js. Vou te mostrar como ela funciona, em quatro partes.
> Primeiro, a forma. É uma esfera com 128 divisões. A cada frame, cada vértice é empurrado pra fora ou pra dentro por uma soma de senos, e é isso que faz ela ondular.
> Como os vértices mudam, as normais também precisam ser recalculadas a cada frame. Senão a luz continua batendo como se a esfera estivesse lisa.
> Segundo, o mouse. Quanto mais ele chega perto do centro, maior fica a amplitude das ondas. A mudança é suavizada, então ela reage sem dar tranco.
> Terceiro, o vidro. É o MeshTransmissionMaterial, do drei: refração, um pouco de aberração cromática e iridescência. O reflexo vem de um mapa HDR de uma praça em Berlim.
> A entrada é do GSAP: a escala vai de zero a um com um ease elástico de pouco mais de dois segundos.
> Quarto, o celular. No iPhone, o Safari pode derrubar o WebGL por falta de memória. Então no celular a esfera usa um quarto dos vértices, a resolução cai, e a cena para de renderizar quando sai da tela.
> Se quiser o componente inteiro, comenta 3D que eu te mando.

## Versão curta (~35 s), se 60 s ficar longo
Corte os blocos 3 e 6. As quatro partes continuam (forma, mouse, vidro, celular).

## Legenda (pronta)
> Como funciona a bolha de vidro do meu portfólio: esfera deformada por senos a cada frame, MeshTransmissionMaterial do drei, entrada com GSAP e um modo mais leve pro celular.
> Comenta 3D que eu te mando o componente.
> #threejs #reactthreefiber #gsap #webgl #creativecoding

## Antes de postar
- [ ] Resposta automática para "3D" enviando o `GlassBlob.jsx` (gist ou repositório). Ela serve pros dois vídeos.
- [ ] Conferir se o HDR `potsdamer_platz_1k.hdr` é da Poly Haven (licença CC0) e dar o crédito na legenda, se quiser

## Material de tela que preciso de você
1. Gravação do hero no desktop, com o mouse indo das bordas até o centro devagar (pra ver a amplitude subir)
2. A mesma página aberta no celular (gravação de tela do próprio celular)
3. Opcional: você no editor rolando o `GlassBlob.jsx`

O wireframe, a comparação com e sem normais, o medidor de amplitude e o close do vidro eu gero em código a partir do
seu próprio componente, com os mesmos parâmetros.

## Visual
Igual ao "Comece aqui", pra série ter cara de perfil só: fundo #0E0E10, texto #D6D9E9, General Sans, código em mono e o
verde #22C55E como único acento (é a cor da luz verde da cena). Texto em caixa baixa e trechos de código curtos, de no
máximo 3 linhas na tela.

## Dicas de gravação
- Leia os números devagar ("cento e vinte e oito", "sessenta e quatro").
- Nomes técnicos podem sair em português mesmo: "mesh transmission material", "drei" (lê-se "drai").
- Salve em `hero_tecnico/audio/narracao.*`.
