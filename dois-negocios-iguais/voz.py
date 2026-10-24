# Silence trim: cut dead air at take edges and inside takes, then butt the six takes into one VO track.
# Energy-based (10 ms RMS) so whisper's stretched word ends never decide a cut; word times follow the same time map.
from pathlib import Path
import subprocess,json,numpy as np
R=Path(__file__).resolve().parent;BASE=R.parent
FF=BASE/'showreel/node_modules/ffmpeg-static/ffmpeg.exe'
VOZ=BASE/'estudio/pedidos/2026-10-21-dois-negocios-iguais-qual-voce-chamaria/arquivos/voz'
TAKES=['voz_Dois-negocios-iguais-Qual-voce_013258.webm','voz_Dois-negocios-iguais-Qual-voce_013306.webm','voz_Dois-negocios-iguais-Qual-voce_013313.webm','voz_Dois-negocios-iguais-Qual-voce_013319.webm','voz_Dois-negocios-iguais-Qual-voce_013327.webm','voz_5-perguntas-para-definir-o-esc_021040.webm']
SR=48000;HOP=480
GAP_IN=.11      # an internal pause longer than MAX_PAUSE becomes this long
MAX_PAUSE=.17
LEAD=.03;TAIL=.09
BETWEEN=[.0,.12,.12,.10,.14,.24]   # silence placed before each take in the final track
START=.12
def decode(f):
    p=subprocess.run([str(FF),'-v','error','-i',str(f),'-af','highpass=f=70','-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True,check=True)
    return np.frombuffer(p.stdout,np.float32).copy()
v1=json.loads((R/'v1/timing.json').read_text(encoding='utf8'))
raw=json.loads((R/'voice/raw-words.json').read_text(encoding='utf8'))
pedido=json.loads((BASE/'estudio/pedidos/2026-10-21-dois-negocios-iguais-qual-voce-chamaria/pedido.json').read_text(encoding='utf8'))
texts=[b['fala'] for b in pedido['roteiro']['blocos']]
track=[np.zeros(int(START*SR),np.float32)];cursor=START;lines=[];report=[]
for i,name in enumerate(TAKES):
    a=decode(VOZ/name);a/=max(1e-4,np.sqrt(np.mean(a**2)))/0.1   # equal loudness per take before the mix
    n=len(a)//HOP;rms=np.sqrt(np.mean(a[:n*HOP].reshape(n,HOP)**2,axis=1))
    db=20*np.log10(rms+1e-9);thr=max(np.percentile(db,95)-27,np.percentile(db,10)+14)
    sp=db>thr
    # drop isolated clicks/breaths shorter than 60 ms (mouse clicks at the start of browser takes)
    lab=np.cumsum(np.r_[1,np.diff(sp.astype(int))!=0]);sp=np.array([v and np.sum(lab==lab[j])>=6 for j,v in enumerate(sp)])
    # hangover: keep 50 ms around every speech frame so consonant tails survive
    k=4;sp=np.convolve(sp.astype(int),np.ones(2*k+1),'same')>0
    idx=np.flatnonzero(sp);s0,s1=idx[0]*HOP/SR,(idx[-1]+1)*HOP/SR
    keep=[];t=max(0,s0-LEAD);run=None
    for f in range(idx[0],idx[-1]+1):
        if not sp[f] and run is None:run=f
        if sp[f] and run is not None:
            a0,a1=run*HOP/SR,f*HOP/SR
            if a1-a0>MAX_PAUSE:keep.append((t,a0+GAP_IN/2));t=a1-GAP_IN/2
            run=None
    keep.append((t,min(len(a)/SR,s1+TAIL)))
    # time map source->trimmed
    def remap(x,keep=keep):
        acc=0
        for k0,k1 in keep:
            if x<k0:return acc
            if x<=k1:return acc+x-k0
            acc+=k1-k0
        return acc
    pieces=[]
    for k0,k1 in keep:
        seg=a[int(k0*SR):int(k1*SR)].copy();f=min(len(seg)//2,int(.008*SR))
        seg[:f]*=np.linspace(0,1,f);seg[-f:]*=np.linspace(1,0,f);pieces.append(seg)
    clip=np.concatenate(pieces);d=len(clip)/SR
    cursor+=BETWEEN[i];track.append(np.zeros(int(BETWEEN[i]*SR),np.float32)) if i else None
    vs=cursor
    if i<5:words=[[w[0],w[1]-v1['lines'][i]['voiceStart'],w[2]-v1['lines'][i]['voiceStart']] for w in v1['lines'][i]['words']]
    else:words=[[w['w'],w['t0'],w['t1']] for w in raw[5]['words']]
    words=[[w,round(vs+remap(t0),3),round(vs+remap(t1),3)] for w,t0,t1 in words]
    track.append(clip);cursor+=d
    lines.append({'id':i+1,'voiceStart':round(vs,3),'d':round(d,3),'source':name,'text':texts[i],'words':words})
    report.append({'take':i+1,'orig':round(len(a)/SR,2),'trim':round(d,2),'cuts':len(keep)-1})
vo=np.concatenate(track)
end=cursor;dur=round(end+2.4,2)
for i,l in enumerate(lines):
    l['t']=0 if i==0 else round(l['voiceStart']-.12,3)
for i,l in enumerate(lines):l['end']=lines[i+1]['t'] if i<5 else dur
import wave
pcm=(np.clip(vo,-1,1)*32767).astype('<i2')
with wave.open(str(R/'voice/vo.wav'),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes(pcm.tobytes())
timing={'source':'faster-whisper small; script spelling; silence-trimmed takes (voz.py); take 6 = ADENDOS 021040','dur':dur,'voEnd':round(end,3),'lines':lines}
(R/'timing.json').write_text(json.dumps(timing,ensure_ascii=False,indent=1),encoding='utf8')
(R/'timing.js').write_text('window.TIMING='+json.dumps(timing,ensure_ascii=False)+';',encoding='utf8')
orig=sum(r['orig'] for r in report)
print(json.dumps(report));print('VO original %.2f s -> %.2f s; film %.2f s'%(orig,end-START-sum(BETWEEN),dur))
for l in lines:print(l['id'],l['t'],l['voiceStart'],l['d'],' '.join(w[0] for w in l['words']))
