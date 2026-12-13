"""Звук для «Титаніка»: python3 audio.py -> sound.wav (голос ElevenLabs з voice/, шуми, музика). Спершу tts.py і layout.py."""
import json, re, wave
import numpy as np

TL = json.loads(re.search(r"\{.*\}", open("timeline.js", encoding="utf-8").read(), re.S).group(0))
SR, DUR = 44100, float(TL["duration"])
N = int(SR * DUR)
out = np.zeros(N)
mus = np.zeros(N)
rnd = np.random.default_rng(7)


def at(t0, sig, gain=1.0, buf=None):
    b = out if buf is None else buf
    i = int(t0 * SR); j = min(N, i + len(sig))
    if j > i:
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
    n = len(x); e = np.ones(n); ia = int(a * SR); ib = int(b * SR)
    if ia: e[:ia] = np.linspace(0, 1, ia)
    if ib: e[-ib:] = np.minimum(e[-ib:], np.linspace(1, 0, ib))
    return x * e


def tone(f, d, a=0.005, dec=0.3, harm=(1, 0.3, 0.1)):
    t = tt(d)
    return sum(h * np.sin(2 * np.pi * f * (i + 1) * t) for i, h in enumerate(harm)) * env(t, a, dec)


def thud(f=70, d=0.35):
    t = tt(d)
    return np.sin(2 * np.pi * f * t * (1 - 0.4 * t)) * env(t, 0.003, 0.09) + 0.3 * lowpass(noise(d), 900) * env(t, 0.001, 0.03)


def click(d=0.03):
    t = tt(d); n = noise(d)
    return (n - lowpass(n, 2500)) * env(t, 0.0005, 0.006)


def pop(f=500):
    t = tt(0.12)
    return np.sin(2 * np.pi * (f * t + 900 * t * t)) * env(t, 0.002, 0.03)


def sweep(f0, f1, d, fn=np.sin):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d)
    return fn(2 * np.pi * np.cumsum(f) / SR)


def whoosh(d=0.45, lo=300, hi=1800):
    t = tt(d)
    return band(noise(d), lo, hi) * np.sin(np.pi * t / d) ** 2


def metal(f, d=0.8):
    return sum(tone(f * r, d, 0.001, 0.25 * d, (1,)) * g for r, g in ((1, 1), (2.76, .6), (5.4, .35), (8.9, .2)))


def hum(d, f=100, g=0.02):
    t = tt(d)
    return fadeio((np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * 2 * f * t) + .15 * np.sin(2 * np.pi * 3 * f * t)) * g + band(noise(d), 200, 2500) * g * .6, .3, .3)


# ---------- голос диктора (ElevenLabs, voice/*.mp3) ----------
import subprocess
import subprocess
S, KW = TL["S"], TL["K"]
TEMPO = TL.get("tempo", 1.0)
vo = np.zeros(N)
FREEZE, UNFREEZE, SNAP = S["FREEZE"], S["UNFREEZE"], S["SNAP"]


def load_mp3(path):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-af", f"atempo={TEMPO}", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


for ln in TL["lines"]:                      # голос: рівний, без обробки — «автовідповідач»
    v = load_mp3(f"voice/{ln['id']}.mp3")
    at(ln["t"], v / max(1e-6, np.max(np.abs(v))), 0.8, vo)


def bell(f=1180, d=1.6): return metal(f, d)
def ocean(d, g=0.06):
    t = tt(d); return fadeio(lowpass(noise(d), 500) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.17 * t)) * g * 4 + band(noise(d), 800, 3000) * g * 0.3, 0.5, 0.5)
def engine(d, f=38, g=0.05):
    t = tt(d); return fadeio((np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * 2 * f * t)) * (0.8 + 0.2 * np.sin(2 * np.pi * 3 * t)) * g + lowpass(noise(d), 120) * g * 2, 0.4, 0.4)
def creak(d, f0=90, f1=60, g=0.3):
    t = tt(d); f = f0 + (f1 - f0) * t / d + 8 * np.sin(2 * np.pi * 7 * t)
    return np.tanh(3 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * band(noise(d), 100, 900) * 4 * g * np.sin(np.pi * t / d)
def scrape(d, g=0.4):
    t = tt(d); return band(noise(d), 400, 3000) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 9 * t))) * g * np.sin(np.pi * t / d) ** .5
def morse(t0, t1, f=720, g=0.05):
    s = t0
    while s < t1:
        d = 0.06 if rnd.random() < 0.6 else 0.18; t = tt(d)
        at(s, np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.004) * np.minimum(1, (d - t) / 0.004), g); s += d + 0.06 + (0.12 if rnd.random() < 0.2 else 0)
def rocket(t0):
    at(t0, fadeio(sweep(500, 2400, 1.0), 0.02, 0.05) * 0.06); at(t0 + 1.0, thud(90, 0.6), 0.5); at(t0 + 1.0, band(noise(1.2), 1500, 7000) * env(tt(1.2), 0.002, 0.25), 0.3)
def bubbles(t0, t1, dens=0.08, g=0.05):
    s = t0
    while s < t1: at(s, pop(250 + rnd.uniform(0, 600)), g); s += rnd.uniform(0.02, dens)
def splashS(t0, g=0.7):
    at(t0, lowpass(noise(1.2), 1800) * env(tt(1.2), 0.005, 0.3), g); at(t0, thud(70, 0.4), 0.4)

# ================= ХОЛОДНЕ ВІДКРИТТЯ =================
at(0, ocean(FREEZE + 0.2, 0.07)); at(0, engine(FREEZE, 38, 0.05))
for f in (110, 146.8): at(0.8, fadeio(np.tanh(2 * np.sin(2 * np.pi * f * tt(1.6))) * 0.06, 0.15, 0.4))   # гудок
at(2.85, whoosh(0.45, 400, 5000), 0.3)
at(5.15, whoosh(0.5, 300, 4000), 0.25); at(5.3, fadeio(band(noise(2.1), 300, 1500) * 0.08, 0.3, 0.3))     # вітер на щоглі
for i in range(6): at(5.6 + i * 0.28, tone(3200, 0.05, 0.002, 0.02, (1,)), 0.01)                          # цокіт зубів
at(7.4, fadeio(sweep(60, 30, 1.3) * 0.12, 0.3, 0.1))
for x in (0.2, 0.6, 1.0): at(8.7 + x, bell(), 0.22)
at(10.15, whoosh(0.4, 500, 5000), 0.3)
for x in (10.55, 10.72): at(x, metal(1650, 0.5), 0.14)                                                   # телеграф
at(10.62, click(0.05), 0.9); at(10.62, thud(140, 0.2), 0.5)
s = 10.4
while s < 12.0: at(s, click(0.02), 0.35); s += max(0.03, 0.12 - (s - 10.4) * 0.06)                       # штурвал
at(12.0, fadeio(sweep(55, 42, 2.2) * 0.1, 0.2, 0.2))
at(12.9, scrape(2.4, 0.35)); at(12.9, creak(2.3, 80, 50, 0.25))                                         # скрегіт
d = 1.2; at(14.2, lowpass(scrape(d, 1.0), 900)); bubbles(14.2, 15.4, 0.05, 0.06)                          # під водою
for i in range(9): at(14.25 + i * 0.12, metal(900 + rnd.uniform(0, 600), 0.25), 0.05)                     # заклепки
for i in range(14): at(15.4 + rnd.uniform(0, 1.15), thud(110 + rnd.uniform(0, 80), 0.15), 0.25)           # лід на палубу
at(15.4, band(noise(1.2), 2000, 7000) * np.linspace(0.05, 0.2, int(1.2 * SR)))

# ================= СТОП-ЧАС =================
at(FREEZE, sweep(500, 35, 1.0) * env(tt(1.0), 0.005, 0.5), 0.4); at(FREEZE, whoosh(1.0, 80, 600), 0.35)
t = tt(UNFREEZE - FREEZE)
at(FREEZE, fadeio((np.sin(2 * np.pi * 41 * t) + 0.4 * np.sin(2 * np.pi * 61.7 * t)) * 0.025, 1.0, 0.3))
for x in (16.85, 16.98, 17.08): at(x, thud(120, 0.15), 0.35)                                             # стук у вентиляторі
at(17.15, whoosh(0.6, 400, 4000), 0.25); at(17.85, thud(80, 0.3), 0.5); at(18.0, metal(523, 0.6), 0.05)

# переходи і наголоси
for k in S:
    if k not in ("FREEZE", "SNAP", "UNFREEZE", "END"): at(S[k] - 0.22, whoosh(0.45, 400, 5000), 0.3)
for k, v in KW.items():
    at(v - 0.12, whoosh(0.22, 800, 6000), 0.15); at(v, thud(60, 0.35), 0.3)
for ln in TL["lines"]:
    if ln.get("icon"): at(ln["t"] + 0.02, pop(600), 0.15)

# ================= СЦЕНИ =================
for x in np.arange(S["FLY"], S["CUT"], 0.9): at(x + rnd.uniform(0, .5), band(noise(0.2), 2000, 6000) * env(tt(0.2), 0.01, 0.06), 0.06)  # газети
at(S["FLY"], ocean(S["CUT"] - S["FLY"], 0.04))
at(KW["SPOIL"], thud(50, 0.6), 0.7); at(KW["SPOIL"], click(0.05), 0.8)
at(KW["POOR"], fadeio(sweep(400, 200, 0.9) * 0.05, 0.02, 0.2))                                            # «сумний» тромбон
at(KW["TRAY"] - 0.35, fadeio(band(noise(S["BOATS"] - KW["TRAY"]), 300, 2500) * 0.12, 0.1, 0.3))            # вода в лотку
at(S["BOATS"] - 1.5, fadeio(band(noise(1.5), 200, 1500) * 0.1, 0.1, 0.2))
at(S["BOATS"] + 3.6, fadeio(band(noise(2.5), 300, 2000) * 0.06, 0.3, 0.3))                                 # натовп
for i in range(6): at(KW["TIDY"] + i * 0.18, tone(2600 + i * 300, 0.2, 0.002, 0.08, (1,)), 0.03)        # блиск
morse(S["RADIO"] + 0.2, LT_ := TL["lines"][7]["t"] - 0.2, 720, 0.04)
morse(TL["lines"][7]["t"], KW["SHUT"] - 0.4, 560, 0.035)
morse(KW["SHUT"] + 0.3, S["SEA"] - 0.3, 760, 0.05)
for x in np.arange(S["RADIO"], TL["lines"][7]["t"], 0.35): at(x + rnd.uniform(0, .2), band(noise(0.15), 2000, 6000) * env(tt(0.15), 0.01, 0.05), 0.05)
at(KW["SHUT"], thud(45, 0.9), 0.8); at(KW["SHUT"], band(noise(0.4), 500, 4000) * env(tt(0.4), 0.002, 0.1), 0.4)
d = S["NEST"] - S["SEA"]; at(S["SEA"], fadeio(band(noise(4.0), 300, 3000) * 0.12, 0.1, 0.4)); at(S["SEA"], engine(4.0, 45, 0.07))
at(S["SEA"] + 4, fadeio(band(noise(d - 4), 100, 600) * 0.03, 0.5, 0.5))
at(S["NEST"], fadeio(band(noise(S["BRIDGE"] - S["NEST"]), 300, 1500) * 0.06, 0.3, 0.3))
at(S["NEST"] + 4.3, metal(1800, 0.4), 0.06)                                                                 # замок
s = S["BRIDGE"] + 0.1
while s < KW["TURN"] - 0.2: at(s, click(0.03), 0.6); at(s, tone(2000, 0.04, 0.001, 0.01, (1,)), 0.04); s += 0.065  # 37 секунд
for x in (KW["TURN"] - 0.05, KW["TURN"] + 0.12): at(x, metal(1650, 0.5), 0.14)
s = KW["TURN"]
while s < S["BRIDGE"] + 5.3: at(s, click(0.02), 0.35); s += 0.05
at(KW["SLOW"], fadeio(sweep(300, 150, 1.6) * 0.04, 0.1, 0.4))
at(S["UNDER"], lowpass(scrape(2.8, 1.0), 800)); bubbles(S["UNDER"], S["UNDER"] + 2.8, 0.04, 0.06)
for i in range(16): at(S["UNDER"] + i * 0.17, metal(900 + rnd.uniform(0, 700), 0.25), 0.05)
at(S["UNDER"] + 2.8, fadeio(lowpass(noise(KW["MATH"] - S["UNDER"] - 2.8), 900) * 0.25, 0.1, 0.2))
at(KW["MATH"], thud(40, 1.0), 0.8)
for x in np.arange(S["DRAW"] + 0.5, S["DRAW"] + 3.5, 0.25): at(x, band(noise(0.18), 3000, 8000) * env(tt(0.18), 0.02, 0.05), 0.08)  # олівець
for i, f in enumerate((523.25, 659.25, 783.99, 1046.5)): at(KW["PLAN"] + i * 0.12, tone(f, 0.6, 0.004, 0.25, (1, .5, .25)), 0.07)  # фанфара
for i in range(10): at(KW["PLAN"] + rnd.uniform(0, 1.5), pop(900 + rnd.uniform(0, 600)), 0.08)
at(S["LAUNCH"], creak(4.0, 140, 110, 0.12)); at(S["LAUNCH"], ocean(S["CALIF"] - S["LAUNCH"], 0.05))
at(KW["COLD"] - 0.3, fadeio(band(noise(3.0), 300, 2500) * 0.05, 0.2, 0.4))                               # вечірка
for i in range(4): at(KW["COLD"] + i * 0.6, tone(1900, 0.2, 0.002, 0.06, (1, .3)), 0.04)                  # «дзінь» келихів
at(S["CALIF"], ocean(S["BREAK"] - S["CALIF"], 0.04))
for k in range(3): rocket(S["CALIF"] + k * 0.9)
s = S["CALIF"] + 3.2
while s < KW["PARTY"] - 0.3: at(s, fadeio(band(noise(0.5), 80, 400) * 0.15, 0.1, 0.2)); s += 1.1            # хропіння
for k in range(4): rocket(KW["PARTY"] - 0.4 + k * 0.5)
at(S["BREAK"], creak(3.3, 70, 45, 0.45)); at(S["BREAK"], ocean(S["CARP"] - S["BREAK"], 0.06))
B = S["BREAK"] + 3.3
at(B, thud(35, 1.5), 1.0); at(B, band(noise(1.5), 300, 5000) * env(tt(1.5), 0.002, 0.4), 0.6); at(B + 0.1, creak(2.5, 60, 30, 0.5))
bubbles(B + 0.5, S["CARP"] - 0.3, 0.05, 0.05)
at(S["CARP"], ocean(S["RULES"] - S["CARP"], 0.03))
for i in range(3): at(S["CARP"] + 0.6 + i * 1.3, fadeio(sweep(1500, 1000, 0.35) * 0.02, 0.05, 0.1))         # чайки
at(S["CARP"] + 3.6, fadeio(np.tanh(2 * np.sin(2 * np.pi * 130 * tt(1.4))) * 0.05, 0.15, 0.4))                # гудок «Карпатії»
at(S["RULES"] + 0.4, thud(70, 0.4), 0.5)
at(S["RULES"] + 3.0, fadeio(sweep(80, 60, 2.8) * 0.05, 0.2, 0.3)); morse(S["RULES"] + 3.4, S["RULES"] + 5.4, 820, 0.03)
at(KW["HORSE"] + 0.25, thud(90, 0.4), 0.7); at(KW["HORSE"] + 0.7, click(0.05), 0.9); at(KW["HORSE"] + 0.7, metal(1800, 0.3), 0.08)
bubbles(KW["HORSE"] - 0.2, S["EXT2"] - 0.2, 0.15, 0.04)
# фінал: стоп-кадр, клац, розмороження, падіння за борт
at(S["EXT2"], fadeio((np.sin(2 * np.pi * 41 * tt(UNFREEZE - S["EXT2"])) * 0.025), 0.5, 0.2))
at(SNAP + 0.3, band(noise(0.05), 2000, 9000) * env(tt(0.05), 0.0005, 0.008), 0.9)
at(SNAP + 0.05, whoosh(0.55, 200, 3000)[::-1], 0.3)
at(UNFREEZE, ocean(S["END"] - UNFREEZE + 1, 0.08)); at(UNFREEZE, engine(S["END"] - UNFREEZE, 38, 0.05))
for i in range(10): at(UNFREEZE + rnd.uniform(0, 0.8), thud(110 + rnd.uniform(0, 80), 0.15), 0.3)
at(UNFREEZE + 0.5, sweep(900, 300, 0.4) * env(tt(0.4), 0.01, 0.2), 0.1)                                 # послизнувся
at(UNFREEZE + 0.6, whoosh(1.0, 200, 3000), 0.25); splashS(UNFREEZE + 1.55)
E = S["END"]
at(E + 0.15, tone(880, 1.6, 0.002, 0.6, (1, 0.3, 0.1)), 0.08)
for f in (220.0, 261.63, 329.63, 440.0): at(E + 0.2 + (f > 300) * 0.12, tone(f, 2.4, 0.004, 0.8, (1, 0.4, 0.15)), 0.05)

# ================= МУЗИКА: напружена, швидка (контраст зі спокійним голосом) =================
beat = 60 / 140; M0, M1 = 19.3, SNAP + 0.3
notes = dict(A=220.0, C=261.63, D=293.66, E=329.63, F=349.23, G=392.0, B=246.94)
prg = [('A', 'C', 'E'), ('F', 'A', 'C'), ('C', 'E', 'G'), ('G', 'B', 'D')]
k = 0
while M0 + k * beat / 4 < M1:
    s = M0 + k * beat / 4; bar = int(k // 16) % 4; ch = prg[bar]; pat = [0, 1, 2, 1][k % 4]
    at(s, tone(notes[ch[pat]] * (2 if k % 8 >= 4 else 1), 0.16, 0.002, 0.05, (1, 0.4, 0.2)), 0.022, mus)
    if k % 2 == 0: n = noise(0.04); at(s, (n - lowpass(n, 7000)) * env(tt(0.04), 0.001, 0.008), 0.035, mus)
    if k % 4 == 0:
        at(s, thud(55, 0.25), 0.22, mus); at(s, tone(notes[ch[0]] / 4, 0.4, 0.004, 0.15, (1, 0.5, .2)), 0.09, mus)
    if k % 8 == 4: n = noise(0.12); at(s, (n - lowpass(n, 1500)) * env(tt(0.12), 0.001, 0.04), 0.1, mus)
    k += 1
for a_, b_ in ((S["UNDER"], S["UNDER"] + 2.8), (FREEZE, S["FLY"]), (S["EXT2"], UNFREEZE)):     # приглушено
    a, b = int(a_ * SR), int(b_ * SR); seg = lowpass(mus[a:b], 600) * 1.3
    x = np.linspace(0, 1, b - a); w = np.clip(np.minimum(x * 15, (1 - x) * 15), 0, 1); mus[a:b] = mus[a:b] * (1 - w) + seg * w
ve = lowpass(np.abs(vo), 6); ve = np.clip(ve / max(1e-6, np.percentile(ve[ve > 1e-4], 60)), 0, 1)
out = np.tanh(out * 1.3) / np.tanh(1.3) * 0.75
out += mus * (1 - 0.55 * ve) + vo
out = np.tanh(out * 1.1) / np.tanh(1.1)
out *= 0.9 / max(1e-6, np.max(np.abs(out)))
out[-int(0.6 * SR):] *= np.linspace(1, 0, int(0.6 * SR))
with wave.open("sound.wav", "wb") as w_:
    w_.setnchannels(1); w_.setsampwidth(2); w_.setframerate(SR)
    w_.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
print("sound.wav", DUR, "s")
