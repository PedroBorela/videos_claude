import fs from 'node:fs';
const R=import.meta.dirname;
const raw=JSON.parse(fs.readFileSync(`${R}/voice/raw-words.json`));
const pedido=JSON.parse(fs.readFileSync(`${R}/../estudio/pedidos/2026-10-21-dois-negocios-iguais-qual-voce-chamaria/pedido.json`));
const starts=[0,4,7.7,12.7,16.2,22.3], vo=[.2,4.05,7.9,12.9,16.4,22.55];
// Recorded take 6 is the requested CTA, replacing the scripted spoken biography.
const text=pedido.roteiro.blocos.map(x=>x.fala);text[5]='Comenta SITE que eu te mando um checklist do que mostrar na primeira tela.';
// Preserve real ASR boundaries, correcting recognizer spelling with the supplied script.
const fixes={1:[[4,'a',1.08,1.16],[5,'apresentação',1.16,1.8]],5:[[5,'vitrine',1.48,1.78],[10,'a',2.94,3.02],[11,'pessoa',3.02,3.3],[12,'a',3.3,3.58],[13,'decidir',3.58,3.82],[14,'se',3.82,3.88],[15,'vale',3.88,4.18],[16,'entrar',4.18,4.42],[17,'em',4.42,4.5],[18,'contato.',4.5,5.04]]};
let lines=raw.map((a,i)=>{
 let words=a.words.map(x=>({...x}));
 if(i===0)words.splice(4,1,{w:'a',t0:1.08,t1:1.16},{w:'apresentação',t0:1.16,t1:1.8});
 if(i===4)words=[...words.slice(0,5),{w:'vitrine',t0:1.48,t1:1.78},...words.slice(6,10),{w:'a',t0:2.94,t1:3.02},{w:'pessoa',t0:3.02,t1:3.3},...words.slice(11,15),{w:'entrar',t0:4.18,t1:4.42},{w:'em',t0:4.42,t1:4.5},words.at(-1)];
 if(i===5){words.splice(1,2,{w:'SITE',t0:.82,t1:1.26});words[6].w='um';}
 return {id:i+1,t:starts[i],end:starts[i+1]??30,voiceStart:vo[i],d:a.duration,source:a.file,text:text[i],words:words.map(w=>[w.w,+(vo[i]+w.t0).toFixed(3),+(vo[i]+w.t1).toFixed(3)])};
});
const timing={source:'faster-whisper-small; supplied-script spelling corrections; recorded CTA take 6',dur:30,lines};
fs.writeFileSync(`${R}/timing.json`,JSON.stringify(timing,null,2));fs.writeFileSync(`${R}/timing.js`,`window.TIMING=${JSON.stringify(timing)};`);
const cues=[['crispy_click',.18,.13],['riser_click',3.65,.10],['scitech',4,.07],['digital_click',5.6,.09],['camera_click_ring',7.7,.09],['modern_shutter',10.8,.08],['confirm',14.8,.11],['woosh',16.05,.11],['ui_riser',19.15,.08],['gears',22.0,.055],['confirm',23.6,.09],['digital_click',26.8,.06]];
fs.writeFileSync(`${R}/beats.json`,JSON.stringify({source:'voice-led event grid, no music requested',beats: [...starts,1.6,2.8,5.6,6.8,9,10.8,11.8,13.6,14.8,17.4,19.3,21,23.6,25.2,26.8,28.5,29.8].sort((a,b)=>a-b),cues:cues.map(([sound,t,gain])=>({sound,t,gain}))},null,2));
const controls={titulo1:['Dois negócios iguais.','Dois negócios · gancho',0,4],titulo2:['Qual você chamaria?','Pergunta · gancho',0,4],preco:['R$ 99','Preço dos dois negócios',4,22.3],produto:['Caixa de som','Produto dos dois negócios',4,22.3],contato:['Quero pedir','Botão de contato',12.7,22.3],nome:['Pedro Borela','Nome',22.3,30],handle:['@pedroborela.dev','Perfil',22.3,30],cta:['Comenta SITE','Chamada final',22.3,30],oferta:['Checklist da primeira tela','Oferta',22.3,30],rosa:['#f30789','Rosa',0,30],lima:['#d5ff22','Lima',0,30],legendas:[true,'Legendas',0,30],movimento:[1,'Intensidade do movimento',0,30],entrada_checklist:[2.2,'Checklist: segundos após o início da cena 6',22.3,30],entrada_confirmacao:[3.55,'Confirmação: segundos após o início da cena 5',16.2,22.3]};
fs.writeFileSync(`${R}/estudio.json`,JSON.stringify({w:1080,h:1920,fps:30,dur:30,pagina:'index.html',audio:'out/mix.wav',controles:Object.fromEntries(Object.entries(controls).map(([k,[valor,rotulo,a,b]])=>[k,{tipo:typeof valor==='boolean'?'booleano':typeof valor==='number'?'numero':valor.startsWith?.('#')?'cor':'texto',valor,rotulo,trecho:[a,b]}]))},null,2));
fs.writeFileSync(`${R}/package.json`,JSON.stringify({name:'dois-negocios-iguais',private:true,type:'module',scripts:{render:'node render.mjs',sheet:'node render.mjs --sheet',serve:'node render.mjs --serve'},dependencies:{'puppeteer-core':'^25.12.0','ffmpeg-static':'^5.3.0'}},null,2));
fs.writeFileSync(`${R}/BRIEF.md`,'---\nworkflow: general-video\nflow: automation\nstoryboard: no\nlength: 30s\naspect: 9:16\nlanguage: pt-BR\n---\n\n# Dois negócios iguais. Qual você chamaria?\n\nFonte: PEDIDO.md, cinco quadros aprovados, seis takes anexados. Recriar composições em código, sem usar os quadros como frames. Rosa + vidro + papel preto e branco + lima. Produto e preço idênticos. Voz original, SFX escolhidos, sem trilha (campo explícito prevalece). Nome e perfil no fechamento; take 6 gravado é CTA, preservado. 1080×1920, 30 fps, 30 s. Render pelo contrato nativo do estúdio (window.seek + node render.mjs). HyperFrames indisponível: npm ENOTFOUND / ENOTCACHED.\n');
console.log('timeline and controls ready');
