import sys, json, wave, numpy as np, sherpa_onnx
M=sys.argv[1]+"/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8"; wav=sys.argv[2]; segs=json.load(open(sys.argv[3])); out=sys.argv[4]
with wave.open(wav) as w: a=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768
rec=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f"{M}/encoder.int8.onnx",decoder=f"{M}/decoder.int8.onnx",joiner=f"{M}/joiner.int8.onnx",tokens=f"{M}/tokens.txt",model_type="nemo_transducer",num_threads=4)
words=[]
for sg in segs:
    s0=max(0,sg["start"]-0.1); s1=sg["end"]+0.1
    x=a[int(s0*16000):int(s1*16000)]
    st=rec.create_stream(); st.accept_waveform(16000,x); rec.decode_stream(st); r=st.result
    toks=r.tokens; ts=r.timestamps
    cur=None
    for tk,t in zip(toks,ts):
        if tk.startswith("▁") or tk.startswith(" ") or cur is None:
            if cur: words.append(cur)
            cur={"w":tk.replace("▁","").strip(),"s":round(s0+t,3)}
        else: cur["w"]+=tk
    if cur: words.append(cur)
    print(round(s0,2), r.text)
# end times: next start or +0.35
for i,w in enumerate(words):
    nx=words[i+1]["s"] if i+1<len(words) else w["s"]+0.4
    w["e"]=round(min(nx, w["s"]+0.6),3)
json.dump(words,open(out,"w"),ensure_ascii=False,indent=0)
