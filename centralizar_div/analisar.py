import wave, numpy as np
w = wave.open('audio/voz16k.wav'); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)/32768
sr=16000; hop=sr//10
for i in range(0,len(a)-hop,hop):
    x=a[i:i+hop]; r=np.sqrt((x**2).mean())
    sp=np.abs(np.fft.rfft(x)); f=np.fft.rfftfreq(len(x),1/sr)
    cen=(sp*f).sum()/(sp.sum()+1e-9); low=sp[f<150].sum()/(sp.sum()+1e-9)
    print(f"{i/sr:5.1f} {'#'*int(r*200):40s} rms={r:.3f} cen={cen:5.0f} low={low:.2f}")
