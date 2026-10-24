from pathlib import Path
import subprocess,json,wave,numpy as np
from faster_whisper import WhisperModel
R=Path(__file__).resolve().parent; BASE=R.parent
FF=BASE/'showreel/node_modules/ffmpeg-static/ffmpeg.exe'
P=BASE/'estudio/pedidos/2026-10-21-dois-negocios-iguais-qual-voce-chamaria'
model=WhisperModel('small',device='cpu',compute_type='int8',local_files_only=True)
lines=[]
for i,f in enumerate(sorted((P/'arquivos/voz').glob('*.webm'))):
 out=R/'voice'/f'{i+1}.wav'
 subprocess.run([str(FF),'-y','-loglevel','error','-i',str(f),'-ac','1','-ar','16000','-c:a','pcm_s16le',str(out)],check=True)
 with wave.open(str(out)) as w:a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
 segs,info=model.transcribe(a,language='pt',word_timestamps=True,vad_filter=False,initial_prompt='Pedro Borela. Sites para negócios. Produto e preço.')
 words=[]
 for s in segs:
  words.extend([{'w':w.word.strip(),'t0':round(w.start,3),'t1':round(w.end,3)} for w in s.words])
 lines.append({'id':i+1,'file':f.name,'duration':len(a)/16000,'words':words,'text':' '.join(w['w'] for w in words)})
 print(i+1,len(a)/16000,lines[-1]['text'],flush=True)
 (R/'voice/raw-words.json').write_text(json.dumps(lines,ensure_ascii=False,indent=2),encoding='utf8')
