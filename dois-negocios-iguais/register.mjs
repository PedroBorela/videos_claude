import fs from 'node:fs';
const R=import.meta.dirname,metaFile=R+'/../estudio/meta.json';
const meta=JSON.parse(fs.readFileSync(metaFile,'utf8'));
const T=JSON.parse(fs.readFileSync(R+'/timing.json')),beats=JSON.parse(fs.readFileSync(R+'/beats.json'));
meta.pecas['dois-negocios-iguais']={titulo:'Dois negócios iguais. Qual você chamaria?',tipo:'reel',marca:'@pedroborela.dev',ambiente:'pedroborela',status:'producao',formato:`9:16 · ${Math.round(T.dur)} s`,principal:'dois-negocios-iguais/out/dois-negocios-iguais.mp4',capa:'dois-negocios-iguais/out/poster.png',
 descricao:'v2 refeita do zero (a v1 foi reprovada): colagem de papel rasgado, fundos animados em shader a partir das imagens do pedido, modelos 3D detalhados (caixa de som em tecido, fachadas, notebook com site bagunçado e limpo), três b-rolls, voz sem silêncios, take 6 novo e fechamento apresentando a marca (sem CTA de comentário).',
 pedido:'estudio/pedidos/2026-10-21-dois-negocios-iguais-qual-voce-chamaria/PEDIDO.md',
 usa:{libs:['three','thinking-orbs','puppeteer-core','ffmpeg-static','faster-whisper','numpy','scipy','pillow'],efeitos:['thinking-orbs','legendas-voz','pull-back-reveal','folha-contato','corte-de-silencio','fundo-shader-imagem','b-roll','sombras-reais'],estilos:['glass-product'],sons:[...new Set(beats.cues.map(c=>c.sound).filter(s=>s!=='sub'))]},
 notas:'Sem trilha (campo Som do pedido). SFX da sfx_lib nos eventos da voz + sub sintetizado nos cortes. Voz: voz.py corta silêncios por energia (27,7 s → 23,9 s). Take 6 = adendo 021040 (os outros dois foram para a lixeira pelo Pedro). v1 guardada em dois-negocios-iguais/v1/.'};
fs.writeFileSync(metaFile,JSON.stringify(meta,null,2)+'\n');
const sfx=JSON.parse(fs.readFileSync(R+'/../sfx_lib/sounds/manifest.json')).sounds;
const used=meta.pecas['dois-negocios-iguais'].usa.sons;
fs.writeFileSync(R+'/CREDITS.md',['# Créditos e fontes (v2)','',
 '- Pedido, quadros e imagens: anexos do Pedro em `estudio/pedidos/2026-10-21-dois-negocios-iguais-qual-voce-chamaria/`. Quadros = referência de composição (não entram no filme).',
 '- Fundos animados: shader de domínio-deformado + mapa de gradiente sobre as imagens enviadas (halftone b3ac3b0e, borrão verde 684c8862, mancha preta bae0715e, gradiente verde 5213612e, holográfico ea5fd4b7 recortado sem a marca d’água, halftone-brilho 502ca38f, teclado 9b0d17bc, cacos de vidro 200d105f).',
 '- B-roll: recortes gerados de mao_grid.jpg (tela aberta para UI ao vivo), comp_check.jpg, TV 4cc29149 e teclado 9b0d17bc; rabiscos lima extraídos de 14050792 (folha free-font).',
 '- Vidro, luz por strips e caixa de som: adaptado de glass-product/demo/studio.js (LemoLab/lemo-opuscar). Thinking orbs: borela_promo/lib/engine.es.js.',
 '- Voz: takes do Pedro; corte de silêncio em voz.py; legendas por faster-whisper small + correção pelo roteiro.',
 '- Fontes: General Sans (Fontshare/ITF), Helvetiker (Three.js). Libs: Three.js, Puppeteer, ffmpeg-static.',
 '','## SFX (sfx_lib)','',...sfx.filter(x=>meta.pecas['dois-negocios-iguais'].usa.sons.includes(x.name)).map(x=>`- ${x.name}: ${x.creator} — ${x.source}`),''].join(String.fromCharCode(10)));
console.log('Peça cadastrada em estudio/meta.json');
