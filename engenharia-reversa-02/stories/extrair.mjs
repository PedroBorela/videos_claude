import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';import ff from '../node_modules/ffmpeg-static/index.js';
const R=import.meta.dirname;
for(const [name,t] of [['01-abertura',6],['02-voz',.5],['03-codigo',24.25],['04-comparacao',69.7],['05-final',87.9]]){const p=spawnSync(ff,['-v','error','-y','-ss',String(t),'-i',path.join(R,'../engenharia-reversa-02_upload.mp4'),'-frames:v','1','-update','1',path.join(R,'referencias',name+'.png')],{encoding:'utf8'});if(p.status)throw Error(p.stderr)}
