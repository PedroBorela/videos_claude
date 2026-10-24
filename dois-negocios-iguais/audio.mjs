// v2 mix: trimmed VO track (voz.py) + SFX placed on the voice events the film also reads + seeded synth sub-thumps.
// No music bed: PEDIDO says "Trilha: sem". Writes out/mix.wav (-14 LUFS, -1 dBTP) and beats.json (contact-sheet times).
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {spawnSync} from 'node:child_process';
import {writeWav} from '../showreel/score.mjs';
const req=createRequire(new URL('../showreel/package.json',import.meta.url));const ff=req('ffmpeg-static');
const R=import.meta.dirname,SR=48000,T=JSON.parse(fs.readFileSync(path.join(R,'timing.json'))),DUR=T.dur,N=Math.ceil(DUR*SR);
const L=new Float32Array(N),Q=new Float32Array(N);
function decode(f,af='anull'){const p=spawnSync(ff,['-v','error','-i',f,'-af',af,'-ar','48000','-ac','1','-f','f32le','-'],{maxBuffer:50e6});if(p.status)throw Error(p.stderr.toString());return new Float32Array(p.stdout.buffer,p.stdout.byteOffset,p.stdout.length/4)}
function add(a,t,gain,pan=0,max=Infinity){const n=Math.min(a.length,Math.floor(max*SR)),p=Math.round(t*SR),l=Math.cos((pan+1)*Math.PI/4),r=Math.sin((pan+1)*Math.PI/4);for(let k=0;k<n;k++){const i=p+k;if(i<0||i>=N)continue;const fade=Math.min(1,k/96,(n-k)/400),v=a[k]*gain*fade;L[i]+=v*l;Q[i]+=v*r}}

// same word lookup as film.js
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]/g,'');
function wt(line,w,n=0){let k=-1;for(const x of T.lines[line-1].words)if(norm(x[0]).startsWith(norm(w))&&++k===n)return x[1];throw Error('word '+w)}
const S=T.lines.map(l=>l.t);
const EV={qual:wt(1,'apresentacao')-.55,escolha:wt(1,'escolha'),produto:wt(2,'produto'),preco:wt(2,'preco'),mesmo2:wt(2,'mesmo',1),procurar:wt(3,'procurar'),vende:wt(3,'vende'),custa:wt(3,'custa'),pedir:wt(3,'pedir'),
 bate:wt(4,'bate'),olho:wt(4,'olho'),entende:wt(4,'entende'),tudo:wt(4,'tudo'),vitrine:wt(5,'vitrine'),ele:wt(5,'ele'),contato5:wt(5,'contato'),pedro:wt(6,'pedro'),crio:wt(6,'crio'),mostrar:wt(6,'mostrar'),facilitar:wt(6,'facilitar')};
EV.final=T.voEnd-.2;

// VO
const vo=decode(path.join(R,'voice/vo.wav'),'acompressor=threshold=0.1:ratio=2.5:attack=6:release=90:makeup=1.2,equalizer=f=3200:t=q:w=1.2:g=2');add(vo,0,1.0);

// SFX cues: [sound, time the transient should land, gain (peak-normalised), pan]
const cues=[];const c=(s,t,g,pan=0,max)=>cues.push({sound:s,t:+t.toFixed(3),gain:g,pan,max});
// S1 hook: storefronts slide in, title lands, cursor hesitates
c('basscrack',.02,.16);c('woosh',.12,.09,-.3);c('deep_whoosh',.22,.07,.3);[0,.07,.14].forEach((d,k)=>c('snap_click',-.2+d+.12,.05,-.3+k*.1));
c('select',EV.qual+.2,.07);c('ui_pop',EV.qual+.36,.06);
for(let k=0;EV.qual+.3+k*.55<S[1]-.1;k++){c('button_3',EV.qual+.3+(k+1)*.55-.02,.07,k%2?-.35:.35);c('ui_pop',EV.qual+.3+k*.55+.32,.05,k%2?.35:-.35)}
c('synth_sparkle',EV.escolha+.05,.06,.3);
// 1→2 whip; hero speaker spins, splits on "produto", tags drop and swing on "mesmo preço"
c('woosh',S[1],.14);c('sub',S[1],.5);c('glass',S[1]+.2,.06,.1);
c('deep_whoosh',EV.produto-.05,.10);c('ripple_textures',EV.produto+.05,.05,0);
c('woosh',EV.mesmo2-.2,.06,-.2);c('pro_golf_hit',EV.mesmo2+.07,.11,-.3);c('pro_golf_hit',EV.mesmo2+.14,.09,.3);c('crispy_click',EV.preco+.1,.05);
// 2→3 TV glitch; the cluttered site piles popups on the laptop
c('glitch_transition',S[2]+.02,.11);c('sub',S[2],.45);
c('open_ui',S[2]+.2,.07,-.1);c('negative_glitch_1',S[2]+.22,.04,-.1);c('notification',S[2]+.5,.05,.2);c('ui_pop',S[2]+.8,.07,.35);c('scitech',S[2]+.3,.04,.2);c('select',S[2]+1.1,.05,-.2);
// b-roll phone
c('modern_shutter',EV.procurar,.10);c('data_loading',EV.procurar+.15,.04,.15,1.4);
c('negative_glitch_1',EV.vende+.02,.07,-.35);c('negative_glitch_2',EV.custa+.02,.07,.35);c('negative_glitch_3',EV.pedir+.02,.07,-.2);
// 3→4 iris; clean site builds, the speaker pops out of the screen
c('switch',S[3]+.01,.12);c('chime',S[3]+.12,.07);c('sub',S[3],.35);
c('reverse_suck_hit',EV.bate+.12,.08,.25);c('glass',EV.bate+.1,.08,.3);
c('button_2',EV.bate-.1+.08,.06,-.2);c('button_2',EV.olho-.05+.08,.07,0);c('button_1',EV.entende-.05+.08,.08,.2);
[0,1,2].forEach(k=>c('crispy_click',EV.tudo+k*.09+.05,.07,-.35));c('success_ui',EV.tudo+.3,.07,.2);
// 4→5 pull-back
c('deep_whoosh',S[4]+.05,.10);c('ui_animations',S[4]+.2,.04,.2,1.2);
// vitrine b-roll
c('camera_click_ring',EV.vitrine,.09);c('gleam',EV.vitrine+.15,.07,.2);c('woosh',EV.ele-.06,.07,-.2);
c('click',EV.contato5+.02,.10,.3);c('notification',EV.contato5+.14,.08,.3);c('confirm',EV.contato5+.47,.08,.2);
// 5→6 paper wipe
c('ripple_textures',S[5]+.02,.10);c('sub',S[5],.4);
c('combo',EV.pedro+.05,.10);c('snap_click',EV.pedro+.2,.06);c("ui_pop",EV.pedro+.45,.07,-.2);c('synth_sparkle',EV.pedro+.5,.05,.3);
// keyboard b-roll
c('crack_flash',EV.crio-.03,.09);c('macbook_keyboard',EV.crio+.05,.07,0,Math.max(.4,EV.mostrar-EV.crio-.1));c('ui_animations',EV.crio+.2,.05,.25,1.3);
c('select',EV.mostrar,.07,-.2);c('button_2',EV.facilitar-.12,.07,.2);
// brand close (no comment CTA: Pedro asked to present the brand instead)
c('glass',EV.final+.05,.11,.2);c('gleam',EV.final+.3,.08,-.1);c('chime',EV.final+.3,.06);c('crispy_click',EV.final+.62,.05,-.2);c('sparkle',EV.final+.9,.06,.3);c('ripple_textures_2',DUR-1.0,.05);

const lib=path.join(R,'../sfx_lib/sounds'),manifest=JSON.parse(fs.readFileSync(path.join(lib,'manifest.json'))).sounds;
// seeded synth sub thump under every scene cut (adds weight the lo-fi library lacks)
let seed=7919;const rand=()=>{seed|=0;seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const sub=new Float32Array(SR*.6);for(let k=0;k<sub.length;k++){const t=k/SR,f=48+70*Math.exp(-t*30);sub[k]=(Math.sin(2*Math.PI*f*t)+(rand()*2-1)*.03*Math.exp(-t*60))*Math.exp(-t*7)}
const used=[];
for(const cue of cues){let a,hit=0,peak=1;if(cue.sound==='sub'){a=sub}else{a=decode(path.join(lib,cue.sound+'.wav'));const m=manifest.find(x=>x.name===cue.sound);hit=m?.hit??0;peak=0;for(let k=0;k<Math.min(a.length,SR);k++)peak=Math.max(peak,Math.abs(a[k]))}
 // duck SFX ~3 dB when they sit on a spoken word
 const onVoice=T.lines.some(l=>l.words.some(w=>cue.t>=w[1]&&cue.t<=w[2]));add(a,cue.t-hit,cue.gain/Math.max(.01,peak)*(onVoice?.7:1),cue.pan,cue.max??Math.min(a.length/SR,1.6));used.push(cue.sound)}
writeWav(path.join(R,'out/mix_raw.wav'),[L,Q]);
const input=path.join(R,'out/mix_raw.wav');let p=spawnSync(ff,['-hide_banner','-i',input,'-af','loudnorm=I=-14:TP=-1:LRA=9:print_format=json','-f','null','-'],{encoding:'utf8'});const m=JSON.parse(p.stderr.slice(p.stderr.lastIndexOf('{'),p.stderr.lastIndexOf('}')+1));
const filter=`loudnorm=I=-14:TP=-1:LRA=9:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
p=spawnSync(ff,['-v','error','-y','-i',input,'-af',filter,'-ar','48000','-c:a','pcm_s24le',path.join(R,'out/mix.wav')]);if(p.status)throw Error(p.stderr.toString());
p=spawnSync(ff,['-hide_banner','-i',path.join(R,'out/mix.wav'),'-af','ebur128=peak=true','-f','null','-'],{encoding:'utf8'});const report=p.stderr.slice(p.stderr.lastIndexOf('Summary:'));console.log(report);
// contact sheet: one frame per scene start and per voice event, plus mid-points of the long stretches
const beats=[...S,...Object.values(EV),EV.final+1.2,DUR-.3].map(x=>+x.toFixed(3)).sort((a,b)=>a-b).filter((x,i,a)=>i===0||x-a[i-1]>.25);
fs.writeFileSync(path.join(R,'beats.json'),JSON.stringify({source:'voice events from timing.json (voz.py); SFX land on these',beats,cues},null,1));
fs.writeFileSync(path.join(R,'out/audio-report.json'),JSON.stringify({targetLUFS:-14,music:false,sfx:cues.length,distinct:[...new Set(used)].length,measurement:report},null,2));
console.log(cues.length,'SFX cues,',new Set(used).size,'distinct sounds; beats',beats.length);
