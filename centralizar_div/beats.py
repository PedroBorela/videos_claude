import wave, numpy as np, json
w = wave.open('audio/voz16k.wav'); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)/32768
sr=16000; n=1024; hop=160
win=np.hanning(n)
frames=np.array([np.abs(np.fft.rfft(a[i:i+n]*win)) for i in range(0,len(a)-n,hop)])
f=np.fft.rfftfreq(n,1/sr)
logS=np.log1p(frames*10)
flux=np.maximum(0,np.diff(logS,axis=0))
low=flux[:,f<200].sum(1); hi=flux[:,(f>2000)].sum(1); full=flux.sum(1)
fps=sr/hop
def norm(x): return (x-x.mean())/(x.std()+1e-9)
o=norm(full)
# tempo by autocorr
ac=np.correlate(o,o,'full')[len(o)-1:]
lags=np.arange(len(ac))/fps
for lo,hi_ in [(0.25,1.2)]:
    m=(lags>lo)&(lags<hi_); i=np.argmax(ac*m); print('best period',lags[i], 'bpm',60/lags[i])
    top=np.argsort(-(ac*m))[:10]; print([(round(lags[k],3),round(ac[k]/ac[0],2)) for k in top])
# peaks
def peaks(x,th,mind=0.08):
    x=norm(x); out=[]
    for i in range(1,len(x)-1):
        if x[i]>th and x[i]>=x[i-1] and x[i]>=x[i+1]:
            t=i/fps
            if not out or t-out[-1][0]>mind: out.append((t,x[i]))
            elif x[i]>out[-1][1]: out[-1]=(t,x[i])
    return out
print('LOW', [round(t,2) for t,v in peaks(low,2.0)])
print('HI ', [round(t,2) for t,v in peaks(hi,2.0)])
print('FULL', [round(t,2) for t,v in peaks(full,1.5)])
