// Voice-led mix. No music bed: explicit PEDIDO 'trilha: sem' wins over the preset list.
// writeWav comes from showreel/score.mjs; its seeded synthesis pattern is reused for a short final glass tick.
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {spawnSync} from 'node:child_process';
import {writeWav} from '../showreel/score.mjs';
const req=createRequire(new URL('../showreel/package.json',import.meta.url));const ff=req('ffmpeg-static');const R=import.meta.dirname,SR=48000,N=30*SR;
const timing=JSON.parse(fs.readFileSync(path.join(R,'timing.json'))),beats=JSON.parse(fs.readFileSync(path.join(R,'beats.json')));
let L=new Float32Array(N),Q=new Float32Array(N);
function decode(f,af='anull'){let p=spawnSync(ff,['-v','error','-i',f,'-af',af,'-ar','48000','-ac','1','-f','f32le','-'],{maxBuffer:20e6});if(p.status)throw Error(p.stderr.toString());return new Float32Array(p.stdout.buffer,p.stdout.byteOffset,p.stdout.length/4)}
function add(a,t,gain,pan=0,max=Infinity){let n=Math.min(a.length,Math.floor(max*SR)),p=Math.round(t*SR),l=Math.cos((pan+1)*Math.PI/4),r=Math.sin((pan+1)*Math.PI/4);for(let k=0;k<n&&p+k<N;k++){if(p+k<0)continue;let fade=Math.min(1,k/160,(n-k)/250),v=a[k]*gain*fade;L[p+k]+=v*l;Q[p+k]+=v*r}}
let voiceLog=[];for(let line of timing.lines){let a=decode(path.join(R,'voice',`${line.id}.wav`),'highpass=f=75,acompressor=threshold=0.09:ratio=2:attack=8:release=100:makeup=1.3');let rms=Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length);let gain=.18/Math.max(rms,.01);add(a,line.voiceStart,gain);voiceLog.push({line:line.id,offset:line.voiceStart,sourceDuration:a.length/SR,gain})}
const manifest=JSON.parse(fs.readFileSync(path.join(R,'../sfx_lib/sounds/manifest.json')));
for(let cue of beats.cues){const a=decode(path.join(R,'../sfx_lib/sounds',`${cue.sound}.wav`));let peak=Math.max(...a.subarray(0,Math.min(a.length,100000)).map(Math.abs));const arr=Array.isArray(manifest)?manifest:manifest.sounds;let meta=arr.find?.(x=>x.name===cue.sound||x.nome===cue.sound);let hit=meta?.hit??0;add(a,cue.t-hit,cue.gain/Math.max(.01,peak),cue.t<12?-.18:.15,Math.min(a.length/SR,.9))}
// Seeded, decaying inharmonic glass click; no sustained harmony or rhythm track.
let seed=7919;function rand(){seed|=0;seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const tick=new Float32Array(SR*.35);for(let k=0;k<tick.length;k++){let t=k/SR;tick[k]=(.5*Math.sin(2*Math.PI*1320*t)+.2*Math.sin(2*Math.PI*1320*2.76*t)+(rand()*2-1)*.08)*Math.exp(-t*27)}add(tick,28.5,.035);
writeWav(path.join(R,'out/mix_raw.wav'),[L,Q]);
const input=path.join(R,'out/mix_raw.wav');let p=spawnSync(ff,['-hide_banner','-i',input,'-af','loudnorm=I=-14:TP=-1:LRA=9:print_format=json','-f','null','-'],{encoding:'utf8'});let m=JSON.parse(p.stderr.slice(p.stderr.lastIndexOf('{'),p.stderr.lastIndexOf('}')+1));let filter=`loudnorm=I=-14:TP=-1:LRA=9:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
p=spawnSync(ff,['-v','error','-y','-i',input,'-af',filter,'-ar','48000','-c:a','pcm_s24le',path.join(R,'out/mix.wav')]);if(p.status)throw Error(p.stderr.toString());
p=spawnSync(ff,['-hide_banner','-i',path.join(R,'out/mix.wav'),'-af','ebur128=peak=true','-f','null','-'],{encoding:'utf8'});let report=p.stderr.slice(p.stderr.lastIndexOf('Summary:'));console.log(report);fs.writeFileSync(path.join(R,'out/audio-report.json'),JSON.stringify({targetLUFS:-14,music:false,voice:voiceLog,cues:beats.cues,measurement:report},null,2));
