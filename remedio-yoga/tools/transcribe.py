import sys, json, wave, numpy as np, sherpa_onnx
M=sys.argv[1]; wav=sys.argv[2]; out=sys.argv[3]
with wave.open(wav) as w: a=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768
rec=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=f"{M}/sherpa-onnx-whisper-turbo/turbo-encoder.int8.onnx",decoder=f"{M}/sherpa-onnx-whisper-turbo/turbo-decoder.int8.onnx",tokens=f"{M}/sherpa-onnx-whisper-turbo/turbo-tokens.txt",language="pt",task="transcribe",num_threads=4)
cfg=sherpa_onnx.VadModelConfig(); cfg.silero_vad.model=f"{M}/silero_vad.onnx"; cfg.silero_vad.min_silence_duration=0.12; cfg.silero_vad.min_speech_duration=0.15; cfg.silero_vad.max_speech_duration=6; cfg.sample_rate=16000
vad=sherpa_onnx.VoiceActivityDetector(cfg,buffer_size_in_seconds=120)
segs=[]
ws=cfg.silero_vad.window_size
for i in range(0,len(a),ws):
    vad.accept_waveform(a[i:i+ws])
    while not vad.empty():
        segs.append((vad.front.start/16000, np.array(vad.front.samples))); vad.pop()
vad.flush()
while not vad.empty():
    segs.append((vad.front.start/16000, np.array(vad.front.samples))); vad.pop()
res=[]
for st,s in segs:
    stx=rec.create_stream(); stx.accept_waveform(16000,s); rec.decode_stream(stx)
    r=stx.result
    res.append({"start":round(st,3),"end":round(st+len(s)/16000,3),"text":r.text.strip(),"ts":list(getattr(r,'timestamps',[]) or []), "tokens":list(getattr(r,'tokens',[]) or [])})
    print(f"{st:6.2f}-{st+len(s)/16000:6.2f} {r.text.strip()}", flush=True)
json.dump(res,open(out,"w"),ensure_ascii=False,indent=1)
