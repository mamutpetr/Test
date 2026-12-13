"""Чорнова озвучка локальним ukrainian-tts (голос dmytro), поки нема кредитів ElevenLabs.
Запуск у venv з espnet: python local_tts.py -> voice/Lx.wav + voice/Lx.json (таймінги букв, рівномірно в межах фрази)."""
import json, os, sys, numpy as np, soundfile as sf, torch
from espnet2.bin.tts_inference import Text2Speech
from kaldiio import load_ark
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lines import LINES
M = os.environ.get("UAM", "/tmp/claude-0/s/264883973791/scratchpad/uam/"); VOICE = os.environ.get("UAVOICE", "dmytro")
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "voice"); os.makedirs(OUT, exist_ok=True)
cwd = os.getcwd(); os.chdir(M)
tts = Text2Speech(train_config=M + "config.yaml", model_file=M + "model.pth", device="cpu"); os.chdir(cwd)
spk = {k: v for k, v in load_ark(M + "spk_xvector.ark")}[VOICE][0]; SR = tts.fs
only = sys.argv[1:]
def trim(w, th=.02):
    a = np.abs(w); idx = np.where(a > th)[0]
    return w[max(0, idx[0] - 200): idx[-1] + 600] if len(idx) else w
for k, (disp, segs) in LINES.items():
    if only and k not in only: continue
    out, chars, st, en, t = [], [], [], [], 0.0
    for i, s in enumerate(segs):
        torch.manual_seed(7)
        with torch.no_grad(): w = tts(s.lower(), spembs=spk)["wav"].view(-1).numpy()
        w = trim(w); d = len(w) / SR; txt = s.replace("+", "")
        n = len(txt)
        for j, c in enumerate(txt): chars.append(c); st.append(t + d * j / n); en.append(t + d * (j + 1) / n)
        out.append(w); t += d
        if i < len(segs) - 1:
            p = .55 if s.endswith("...") else (.18 if s.endswith(",") or s.endswith(":") else .32)
            out.append(np.zeros(int(p * SR))); chars.append(" "); st.append(t); en.append(t + p); t += p
    a = np.concatenate(out); a = a / max(1e-6, np.abs(a).max()) * .9
    sf.write(f"{OUT}/{k}.wav", a, SR, "PCM_16")
    json.dump({"text": " ".join(segs), "chars": chars, "start": st, "end": en, "engine": "ukrainian-tts/" + VOICE}, open(f"{OUT}/{k}.json", "w"), ensure_ascii=False)
    print(k, f"{t:.2f}s", flush=True)
