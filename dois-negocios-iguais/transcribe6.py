# Transcribe the chosen take 6 (ADENDOS: voz_..._021040.webm) with word timestamps.
from pathlib import Path
import subprocess,json,wave,numpy as np
from faster_whisper import WhisperModel
R=Path(__file__).resolve().parent; BASE=R.parent
FF=BASE/'showreel/node_modules/ffmpeg-static/ffmpeg.exe'
src=BASE/'estudio/pedidos/2026-10-21-dois-negocios-iguais-qual-voce-chamaria/arquivos/voz/voz_5-perguntas-para-definir-o-esc_021040.webm'
out=R/'voice/6.wav'
subprocess.run([str(FF),'-y','-loglevel','error','-i',str(src),'-ac','1','-ar','16000','-c:a','pcm_s16le',str(out)],check=True)
with wave.open(str(out)) as w:a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
model=WhisperModel('small',device='cpu',compute_type='int8',local_files_only=True)
segs,_=model.transcribe(a,language='pt',word_timestamps=True,vad_filter=False,initial_prompt='Eu sou o Pedro Borela. Crio sites que ajudam negócios a mostrar o que oferecem e facilitar o primeiro contato.')
words=[{'w':w.word.strip(),'t0':round(w.start,3),'t1':round(w.end,3)} for s in segs for w in s.words]
raw=json.loads((R/'voice/raw-words.json').read_text(encoding='utf8'))
raw[5]={'id':6,'file':src.name,'duration':len(a)/16000,'words':words,'text':' '.join(x['w'] for x in words)}
(R/'voice/raw-words.json').write_text(json.dumps(raw,ensure_ascii=False,indent=2),encoding='utf8')
print(raw[5]['duration'],raw[5]['text']);print(words)
