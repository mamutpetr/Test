"""Звук для «Бутерброда»: python3 audio.py -> sound.wav (голос з voice/*.wav, шуми, лоу-фай біт). Спершу local_tts.py і layout.py."""
import json, re, wave, subprocess
import numpy as np

TL = json.loads(re.search(r"\{.*\}", open("timeline.js", encoding="utf-8").read(), re.S).group(0))
SR, DUR = 44100, float(TL["duration"])
N = int(SR * DUR)
out = np.zeros(N); mus = np.zeros(N); vo = np.zeros(N)
rnd = np.random.default_rng(11)
S, K = TL["S"], TL["K"]
TEMPO = TL.get("tempo", 1.0)
LT = {ln["id"]: ln["t"] for ln in TL["lines"]}


def at(t0, sig, gain=1.0, buf=None):
    b = out if buf is None else buf
    i = int(t0 * SR); j = min(N, i + len(sig))
    if j > i >= 0:
        b[i:j] += sig[: j - i] * gain


def tt(d): return np.arange(int(d * SR)) / SR
def noise(d): return rnd.uniform(-1, 1, int(d * SR))
def env(t, a, d): return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    k = (1 - a) * a ** np.arange(int(SR * 5 / cutoff) + 8)
    return np.convolve(x, k)[: len(x)]


def band(x, lo, hi): return lowpass(x, hi) - lowpass(x, lo)


def fadeio(x, a=0.05, b=0.1):
    n = len(x); e = np.ones(n); ia = min(n, int(a * SR)); ib = min(n, int(b * SR))
    if ia: e[:ia] = np.linspace(0, 1, ia)
    if ib: e[-ib:] = np.minimum(e[-ib:], np.linspace(1, 0, ib))
    return x * e


def tone(f, d, a=0.005, dec=0.3, harm=(1, 0.3, 0.1)):
    t = tt(d)
    return sum(h * np.sin(2 * np.pi * f * (i + 1) * t) for i, h in enumerate(harm)) * env(t, a, dec)


def thud(f=70, d=0.35):
    t = tt(d)
    return np.sin(2 * np.pi * f * t * (1 - 0.4 * t)) * env(t, 0.003, 0.09) + 0.3 * lowpass(noise(d), 900) * env(t, 0.001, 0.03)


def pop(f=500):
    t = tt(0.12)
    return np.sin(2 * np.pi * (f * t + 900 * t * t)) * env(t, 0.002, 0.03)


def sweep(f0, f1, d):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def whoosh(d=0.45, lo=300, hi=1800):
    t = tt(d)
    return band(noise(d), lo, hi) * np.sin(np.pi * t / d) ** 2


def splat(t0, g=0.6):     # м'який шльоп масла
    d = 0.35; t = tt(d)
    at(t0, lowpass(noise(d), 1400) * env(t, 0.002, 0.05), g)
    at(t0, np.sin(2 * np.pi * 120 * t * (1 - 0.6 * t)) * env(t, 0.002, 0.06), g * 0.6)
    at(t0 + 0.03, band(noise(0.2), 2000, 6000) * env(tt(0.2), 0.001, 0.03), g * 0.25)


def boing(t0, g=0.12):
    d = 0.6; t = tt(d); f = 180 + 120 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 4)
    at(t0, np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, 0.003, 0.25), g)


def ding(t0, f=1568, g=0.06): at(t0, tone(f, 1.2, 0.002, 0.4, (1, 0.25, 0.1)), g)


def meow(t0, g=0.08):
    d = 0.6; t = tt(d); f = 500 + 300 * np.sin(np.pi * t / d) - 150 * t
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    at(t0, band(s * (1 + 0.3 * noise(d)), 300, 3500) * np.sin(np.pi * t / d) ** 0.7, g)


def hiss(t0, d=0.9, g=0.18):
    at(t0, fadeio(band(noise(d), 2500, 9000), 0.03, 0.3), g)


def scratch(t0, g=0.25):
    for i in range(4):
        d = 0.12; at(t0 + i * 0.03, band(noise(d), 1200, 7000) * np.sin(np.pi * tt(d) / d), g)


def applause(t0, d, g=0.07):
    s = t0
    while s < t0 + d:
        at(s, band(noise(0.03), 900, 6000) * env(tt(0.03), 0.001, 0.008), g * (0.5 + rnd.random()))
        s += rnd.uniform(0.004, 0.02)


def load_wav(path):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-af", f"atempo={TEMPO}", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


# ---------- голос ----------
for ln in TL["lines"]:
    v = load_wav(f"voice/{ln['id']}.wav")
    at(ln["t"], v / max(1e-6, np.max(np.abs(v))), 0.85, vo)

# ---------- переходи між кадрами ----------
CUTS = [7.66, 12.48, 17.07, 21.98, 26.64, 31.76, 41.06, 47.55, 52.15, 56.01, 60.03, 65.62, 70.33, 77.01, 82.11, 84.78,
        90.35, 95.47, 103.15, 109.8, 112.7, 118.51, 121.84, 125.78, 130.29, 140.27, 141.62, 150.82, 155.75, 164.33]
for c in CUTS: at(c - 0.2, whoosh(0.42, 400, 5000), 0.22)
for ln in TL["lines"]:
    if ln.get("icon"): at(ln["t"] + 0.12, pop(650), 0.12)

# штампи/наголоси — легкий удар
STAMPS = [K["DOWN"], K["PHYS"], K["HALF"], K["ARR"], K["SHORT"] + 1.2, K["STOP"], K["WRONG"] + .5, K["PZ"] + 1.8,
          K["NOBEL"] + 1.3, K["CATNO"], K["PUSH"], K["BON"]]
for s in STAMPS: at(s, thud(65, 0.35), 0.45); at(s, band(noise(0.08), 500, 4000) * env(tt(0.08), 0.001, 0.02), 0.2)

# ================= СЦЕНИ =================
L1 = LT["L1"]
for i in range(6): at(L1 + 1.2 + i * 0.22, band(noise(0.15), 1500, 5000) * np.sin(np.pi * tt(0.15) / 0.15), 0.05)   # ніж по хлібу
at(L1 + 2.2, tone(2400, 0.6, 0.002, 0.2, (1,)), 0.03)                                                               # «блиск»
at(0.3, fadeio(band(noise(7), 200, 1200) * 0.012, 1, 1))                                                             # чайник
meow(L1 + 5.0, 0.07); at(L1 + 5.35, whoosh(0.5, 800, 3000), 0.08)
splat(8.77, 0.7)
at(K["KARMA"] - .3, fadeio(sweep(200, 90, 1.6) * 0.04, 0.2, 0.5))                                                    # космос
for i in range(8): at(K["PHYS"] - .1 + i * .35, band(noise(0.25), 2500, 7000) * env(tt(.25), .01, .06), 0.07)       # крейда
for i in range(40): at(K["TOAST3"] + (i / 40) ** (1 / 1.3) * (S["L4"] - K["TOAST3"]), pop(400 + rnd.uniform(0, 300)), 0.05)  # лічба
at(K["SLIDE"] - .2, fadeio(band(noise(1.6), 300, 1200), .1, .2), 0.06)                                               # зісковзує
at(34.66, fadeio(sweep(900, 220, 5.1), 0.05, 0.4), 0.03)                                                             # повільне падіння
splat(39.84, 0.5); splat(K["ARR"] - 0.2, 0.7)
at(K["TALL"] - .2, fadeio(sweep(200, 900, 0.8), .05, .2), 0.05)
at(S["L6"] + 0.9, whoosh(1.3, 200, 2000), 0.2)
at(K["BONK"] + .5, thud(150, 0.4), 0.9); boing(K["BONK"] + .55, 0.16)
for i in range(5): at(K["BONK"] + .7 + i * 0.15, tone(2600 + 300 * (i % 2), 0.18, 0.002, 0.05, (1,)), 0.025)
at(K["SHORT"] + .4, fadeio(sweep(300, 90, 1.2), .05, .2), 0.08)                                                      # сплющує
applause(K["IG"] - 0.2, 3.6, 0.06)
for i, f in enumerate((523.25, 659.25, 783.99, 1046.5)): at(K["IG"] + i * 0.12, tone(f, 0.7, 0.004, 0.25, (1, .5, .25)), 0.06)
s = S["L8"] + 0.3
while s < K["PCT"] - 0.4: splat(s, 0.12 + 0.1 * rnd.random()); s += rnd.uniform(0.08, 0.3)                           # 10 000 бутербродів
at(K["PCT"], fadeio(sweep(300, 900, 1.4), .02, .2), 0.04); ding(K["PCT"] + 1.4)
at(K["HUNGRY"] + .2, fadeio(sweep(400, 180, 1.4), .02, .4), 0.06)                                                    # сумний тромбон
at(LT["L9"] + .3, band(noise(0.5), 300, 2000) * np.sin(np.pi * tt(.5) / .5), 0.12)                                   # книжка
at(S["L10"], fadeio(band(noise(S["L11"] - S["L10"]), 200, 900) * 0.04, 0.5, 0.5))                                     # вітер у пустелі
R0 = S["L10"] + 1.4; d = K["STOP"] - R0
at(R0, fadeio(lowpass(noise(d), 400) * 1.2 + band(noise(d), 800, 4000) * 0.3, 0.05, 0.05), 0.35)                      # ракета
at(R0, fadeio(sweep(80, 260, d), 0.05, 0.05), 0.08)
at(K["STOP"], thud(40, 1.2), 1.0); at(K["STOP"], band(noise(1.5), 600, 6000) * env(tt(1.5), 0.002, 0.3), 0.45)
at(K["STOP"] + .05, fadeio(sweep(2500, 900, 1.0), .01, .3), 0.04)                                                    # скрегіт гальм
at(K["WRONG"] + .5, fadeio(sweep(500, 250, .5), .01, .1), 0.06)
for i in range(3): at(K["ZERO"] - 1.0 + i * 0.4, tone(3000, 0.1, 0.002, 0.04, (1,)), 0.03)
at(K["ZERO"], fadeio(sweep(600, 300, 0.6), .01, .2), 0.06)                                                           # «ву-ву»
for i in range(10): at(K["COMB"] + .6 + i * .14, band(noise(0.1), 3000, 9000) * np.sin(np.pi * tt(.1) / .1), 0.06)  # гребінець
ding(K["COMB"] + 2.0, 1318.5)
at(K["PZ"], fadeio(sweep(1400, 180, 1.9), .02, .1), 0.06)                                                            # «пі-у-у»
meow(K["CAT"] - 0.1, 0.08)
for i in range(4): at(K["CAT"] + .3 + i * .2, band(noise(0.15), 1000, 5000) * np.sin(np.pi * tt(.15) / .15), 0.08)   # скотч
d = K["CATNO"] - 0.5 - K["SPIN"] + 0.3
t = tt(d); f = 90 + 160 * np.minimum(1, t / 3)
at(K["SPIN"] - .3, fadeio(np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t)), .4, .3), 0.05)  # генератор
for i, f in enumerate((523.25, 659.25, 783.99, 1046.5, 1318.5)): at(K["NOBEL"] + 1.3 + i * 0.1, tone(f, 0.9, 0.004, 0.3, (1, .5, .25)), 0.05)
at(K["CATNO"] - .5, fadeio(sweep(250, 60, 0.6), .01, .2), 0.08)                                                      # запис зупинився
hiss(K["CATNO"]); scratch(K["CATNO"] + 0.5)
at(K["PUSH"] + .05, whoosh(0.35, 600, 4000), 0.3); at(K["PUSH"] + .1, thud(200, 0.15), 0.3)
at(K["PUSH"] + .1 + 0.389 / .45, thud(110, 0.2), 0.3); ding(K["PUSH"] + .1 + 0.389 / .45 + .1, 1568)
for i in range(5): at(K["OVER"] + i * .25, band(noise(.08), 1500, 5000) * env(tt(.08), .002, .02), 0.06)            # хрум
splat(S["L15"] + 0.2, 0.3); meow(K["SUM"] + 3.5, 0.05)
for i, f in enumerate((783.99, 1046.5)): at(K["BON"] + i * .15, tone(f, 1.0, 0.002, 0.4, (1, .3)), 0.06)
E = S["END"]
for f in (261.63, 329.63, 392.0, 493.88): at(E + 0.3, tone(f, 3.0, 0.01, 1.0, (1, 0.4, 0.15)), 0.035)

# ================= МУЗИКА: лінивий лоу-фай біт ~82 bpm =================
beat = 60 / 82; M0, M1 = 0.0, DUR - 0.5
chords = [(146.83, 174.61, 220.0, 261.63), (98.0, 174.61, 246.94, 293.66), (130.81, 164.81, 246.94, 329.63), (110.0, 164.81, 196.0, 261.63)]
nb = int((M1 - M0) / beat)
for b in range(nb):
    s = M0 + b * beat; bar = (b // 4) % 4; ch = chords[bar]; sw = beat * 0.56
    if b % 4 == 0:          # акорд «родес»
        for j, f in enumerate(ch[1:]): at(s + j * 0.015, tone(f, beat * 4, 0.02, 1.4, (1, 0.25, 0.06)), 0.018, mus)
        at(s, tone(ch[0] / 2, beat * 2, 0.01, 0.6, (1, 0.5, 0.1)), 0.07, mus)
    if b % 4 == 2: at(s + sw, tone(ch[0] / 2, beat, 0.01, 0.3, (1, 0.5)), 0.05, mus)
    if b % 2 == 0: at(s, thud(52, 0.4), 0.28, mus)
    if b % 4 == 3: at(s + sw, thud(52, 0.3), 0.15, mus)
    if b % 2 == 1: n = noise(0.18); at(s, lowpass(n - lowpass(n, 900), 5000) * env(tt(.18), .002, .05), 0.16, mus)
    for k in (0, 1):
        n = noise(0.05); at(s + k * sw, (n - lowpass(n, 6000)) * env(tt(.05), .001, .012), 0.035 * (1 if k == 0 else 0.6), mus)
crack = np.zeros(N)
for i in rnd.integers(0, N - 100, int(DUR * 9)): crack[i] = rnd.uniform(-1, 1)
mus += lowpass(crack, 3000) * 0.08 + lowpass(rnd.uniform(-1, 1, N), 800) * 0.004
mus = lowpass(mus, 5000)
# тиша на «запис зупинився» перед котом
a, b = int((K["CATNO"] - 0.5) * SR), int((S["L14"] + 0.2) * SR); mus[a:b] *= np.linspace(1, 0, b - a) ** 4
ve = lowpass(np.abs(vo), 6); ve = np.clip(ve / max(1e-6, np.percentile(ve[ve > 1e-4], 60)), 0, 1)
out = np.tanh(out * 1.3) / np.tanh(1.3) * 0.7
out += mus * (1 - 0.5 * ve) * 1.1 + vo
out = np.tanh(out * 1.1) / np.tanh(1.1)
out *= 0.9 / max(1e-6, np.max(np.abs(out)))
out[-int(0.8 * SR):] *= np.linspace(1, 0, int(0.8 * SR))
with wave.open("sound.wav", "wb") as w_:
    w_.setnchannels(1); w_.setsampwidth(2); w_.setframerate(SR)
    w_.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
print("sound.wav", DUR, "s")
