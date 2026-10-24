import path from 'node:path';import {spawnSync} from 'node:child_process';import ff from '../node_modules/ffmpeg-static/index.js';
const R=import.meta.dirname;
for(const [name,t] of [['01-programado',3.3],['02-orbe',5.9],['03-pedro',8.7],['04-sistemas',10.95],['05-produtos',13.35],['06-ia',15.8],['07-escopo',19.15],['08-final',25.4]]){const p=spawnSync(ff,['-v','error','-y','-ss',String(t),'-i',path.join(R,'../out/borela_promo.mp4'),'-frames:v','1','-update','1',path.join(R,'referencias',name+'.png')],{encoding:'utf8'});if(p.status)throw Error(p.stderr)}
