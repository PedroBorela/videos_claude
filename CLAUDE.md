# Motion studio rules

## Render contract
- Every film is a pure function of time: `window.seek(t)` paints frame t.
- No CSS transitions, no setTimeout, no requestAnimationFrame in render mode,
  no state carried between frames. Seeded noise only (mulberry32), never Math.random.
- Render with `node render.mjs`, encode H.264 yuv420p, CRF 16.

## Editable in the Estúdio (every new film)
- Ship `estudio.json` with `controles` for on-screen texts, colors and key
  timings: `{ "chave": { "tipo": "texto|numero|cor|booleano|escolha", "valor", "rotulo", "trecho" } }`.
- The film reads them via `const CTRL = window.CONTROLES || {}`, with the
  in-code values as defaults, so it renders the same with or without them.
- `render.mjs` injects the same values into the page (see showreel/render.mjs),
  so a full render matches the Estúdio's Ensaio.
- For later edits, change only the affected scene and re-render that range
  in the Ensaio (render por trechos), never the whole film.

## Look
- Banned defaults: centered title on gradient, everything fading in,
  corner labels and frame borders, glow on UI chrome, generic particle bursts.
- One display face, one UI face. One accent color unless the brief says otherwise.
- Every 2 to 4 seconds something new must happen on screen.

## Sound
- Score and SFX are synthesized in code unless a track is supplied.
- Place hits on the measured beat grid (beats.json). Loudness -14 LUFS.

## Loop before you show me anything
1. Render one frame per beat as a contact sheet and LOOK at it.
2. Score it 1-10 on: hook in first 2s, readability at phone size,
   motion quality, variety, brand accuracy, sound sync.
3. Fix the 3 worst problems. Repeat until every score is 8+.
4. Only then do the full render.
