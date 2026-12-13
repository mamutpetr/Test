"""Звук для v4: python3 audio.py -> sound.wav (голос ElevenLabs з voice/, шуми, музика). Спершу tts.py і layout.py."""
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
S, KW = TL["S"], TL["K"]
TEMPO = TL.get("tempo", 1.0)
vo = np.zeros(N)


def load_mp3(path):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-af", f"atempo={TEMPO}", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


for ln in TL["lines"]:
    v = load_mp3(f"voice/{ln['id']}.mp3")
    v = v / max(1e-6, np.max(np.abs(v)))
    if S["CHAN"] <= ln["t"] < S["EXT2"]:          # у масці: легкий «підводний» відтінок
        v = 0.55 * v + 0.6 * lowpass(v, 2200)
    at(ln["t"], v, 0.8, vo)

# ================= ХОЛОДНЕ ВІДКРИТТЯ =================
t = tt(5.0)
at(0, fadeio(band(noise(5.0), 100, 600) * 0.05 + np.sin(2 * np.pi * 55 * t) * 0.03, 0.6, 0.1))   # ніч, вітер
for i in range(16): at(0.2 + i * 0.3 + (i % 3) * 0.05, tone(4300, 0.06, 0.003, 0.015, (1,)), 0.012)
at(3.2, fadeio(whoosh(1.85, 150, 2500) * np.linspace(0.2, 1.6, int(1.85 * SR)), 0.2, 0.02), 0.25)     # наїзд у вікно
at(3.2, sweep(60, 240, 1.8) * np.linspace(0, 0.08, int(1.8 * SR)))
at(5.0, hum(8.8, 100, 0.022))                                                                            # гул пультової
for s, f in ((5.3, 1250), (6.2, 1500), (6.9, 1100), (7.3, 1350)): at(s, tone(f, 0.09, 0.002, 0.03, (1,)), 0.05)
for s in (8.0, 8.99): at(s, click(0.04), 0.5); at(s, tone(2500, 0.05, 0.001, 0.01, (1,)), 0.05)       # годинник
at(9.2, sweep(600, 90, 1.4) * np.minimum(1, tt(1.4) / 0.1), 0.08)
for s in (10.3, 10.6): at(s, tone(880, 0.12, 0.002, 0.05, (1, 0.2)), 0.11)
for s in (10.95, 11.3, 11.75, 12.05): at(s, thud(52, 0.3), 0.4)                                        # серце
at(11.6, sweep(300, 120, 0.12) * env(tt(0.12), 0.005, 0.05), 0.18)                                     # ковтає
at(12.22, whoosh(0.6, 200, 1200), 0.2)
at(13.2, click(0.05), 0.8); at(13.2, thud(170, 0.15), 0.35)                                           # КЛАЦ
s, i = 13.3, 0
while s < 13.8:
    q = tt(0.25); at(s, np.tanh(3 * np.sin(2 * np.pi * (640 if i % 2 == 0 else 880) * q)) * np.minimum(1, q / 0.01), 0.05); s += 0.25; i += 1
# активна зона: скрегіт стрижнів, гул наростає
d = 1.8; t = tt(d)
at(13.8, band(noise(d), 300, 1400) * (0.15 + 0.5 * (t / d)) * 0.6)
at(13.8, sweep(40, 160, d, lambda p: np.tanh(2 * np.sin(p))) * (t / d) ** 2 * 0.35)
at(13.8, lowpass(noise(d), 120) * (t / d) ** 2 * 2.2)
at(15.6, band(noise(0.5), 3000, 9000) * env(tt(0.5), 0.001, 0.1), 0.7); at(15.6, thud(45, 0.8), 0.6)  # спалах
t = tt(1.4); at(15.75, np.sin(2 * np.pi * 3400 * t) * 0.02 * np.minimum(1, t / 0.2) * np.maximum(0, 1 - t / 1.4))  # тиша, дзвін
at(15.9, whoosh(1.0, 200, 900), 0.08)
# БАБАХ, обрізаний «стоп-часом»
t = tt(3.0)
mix = np.sin(2 * np.pi * np.cumsum(55 * np.exp(-t * 0.8) + 22) / SR) * env(t, 0.004, 0.9) * 0.9 + lowpass(noise(3.0), 700) * env(t, 0.002, 0.6) * 2.4 + band(noise(3.0), 1500, 8000) * env(t, 0.001, 0.15) * 0.35
cut = int((17.6 - 17.0) * SR); mix[cut:] *= np.exp(-np.arange(len(mix) - cut) / (0.05 * SR))
at(17.0, mix)

# ================= СТОП-ЧАС і оповідач =================
FREEZE, UNFREEZE, SNAP = S["FREEZE"], S["UNFREEZE"], S["SNAP"]
at(FREEZE, sweep(500, 35, 1.0) * env(tt(1.0), 0.005, 0.5), 0.4); at(FREEZE, whoosh(1.0, 80, 600), 0.35)
t = tt(UNFREEZE - FREEZE)
at(FREEZE, fadeio((np.sin(2 * np.pi * 41 * t) + 0.4 * np.sin(2 * np.pi * 61.7 * t)) * 0.03, 1.0, 0.3))
at(18.3, whoosh(0.35, 600, 4000), 0.15); at(18.6, metal(523, 0.7), 0.06); at(19.1, sweep(220, 660, 0.25) * env(tt(0.25), 0.005, 0.12), 0.18)

# свипи-переходи між локаціями
for k in ("TURB", "CR2", "HALL", "ROD", "EXT2"): at(S[k] - 0.2, whoosh(0.45, 400, 5000), 0.32)
at(S["CHAN"] - 0.2, whoosh(0.4, 300, 3000), 0.25); at(S["CHAN"], band(noise(0.8), 200, 3000) * env(tt(0.8), 0.003, 0.25), 0.4)  # «бульк»
# кран-удари камери: короткий «вжик» + низький удар
for k in ("GO", "BRAVE", "PEDAL", "FAST", "ALL"):
    at(KW[k] - 0.12, whoosh(0.22, 800, 6000), 0.16); at(KW[k], thud(65, 0.3), 0.18)

# машинний зал: турбіна на вибігу + біг
d = S["CR2"] - S["TURB"]; t = tt(d); f = 420 * np.exp(-t * 0.18)
at(S["TURB"], fadeio((np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * 0.03 + band(noise(d), 80, 500) * 0.05, 0.1, 0.2))
s = S["TURB"] + 0.25
while s < S["TURB"] + 4.5: at(s, thud(150 + 30 * rnd.random(), 0.06), 0.07); s += 0.11
# пультова 2: годинник шалено крутиться
at(S["CR2"], hum(S["HALL"] - S["CR2"], 100, 0.02))
s = S["CR2"] + 0.3
while s < S["CR2"] + 3.0: at(s, click(0.02), 0.2); s += max(0.035, 0.16 - (s - S["CR2"] - 0.3) * 0.06)
# центральний зал: стрижні вистрибують, луна
RODX = [960 + i * 40 * (.75 + .25 * (j + 7) / 14) for i, j in [(-11, -3), (-7, 4), (-3, -5), (1, 2), (5, -2), (9, 5), (12, 0), (-14, 1)]]
lts = np.linspace(0, 6, 6000)
ux = 280 + (1650 - 280) * (lambda p: p * p * (3 - 2 * p))(np.clip((lts - 0.5) / 4.1, 0, 1))
for x in RODX:
    k = np.argmax(ux >= x - 40)
    if ux[k] >= x - 40:
        s0 = S["HALL"] + lts[k]
        at(s0, thud(85, 0.35), 0.3); at(s0 + 0.15, metal(310, 0.9), 0.05); at(s0 + 0.4, metal(310, 0.9), 0.02)
s = S["HALL"] + 0.5
while s < S["HALL"] + 4.6: at(s, thud(140 + 30 * rnd.random(), 0.07), 0.06); s += 0.11
at(S["HALL"], hum(S["CHAN"] - S["HALL"], 60, 0.015))
# канал: бульбашки густішають, гул води
d = S["ROD"] - S["CHAN"]; s = S["CHAN"] + 0.1
while s < S["ROD"]:
    q = (s - S["CHAN"]) / d; at(s, pop(250 + rnd.uniform(0, 500)), 0.05 + 0.06 * q); s += rnd.uniform(0.03, 0.2) * (1.2 - q)
at(S["CHAN"], fadeio(lowpass(noise(d), 300) * np.linspace(0.6, 1.4, int(d * SR)) * 0.5, 0.2, 0.2))
# стрижень: механізм, спалах реакції на слові «прискорили»
F = KW["FAST"]; d = F - S["ROD"]; t = tt(d); at(S["ROD"] + 0.2, band(noise(d), 500, 1600) * 0.12 + sweep(90, 70, d) * 0.04)
at(F, thud(40, 1.2), 0.7); at(F, sweep(80, 400, 2.6, lambda p: np.tanh(2 * np.sin(p))) * np.linspace(0.02, 0.18, int(2.6 * SR)))
d = S["EXT2"] - F; at(F, fadeio(lowpass(noise(d), 150) * np.linspace(0.5, 2.2, int(d * SR)), 0.01, 0.3))
# екстер'єр: клацання, розмороження, полетів
at(SNAP + 0.3, band(noise(0.05), 2000, 9000) * env(tt(0.05), 0.0005, 0.008), 0.9)
at(SNAP + 0.05, whoosh(0.55, 200, 3000)[::-1], 0.3)
t = tt(3.0)
at(UNFREEZE, np.sin(2 * np.pi * np.cumsum(50 * np.exp(-t * 0.8) + 22) / SR) * env(t, 0.004, 0.8) * 0.9 + lowpass(noise(3.0), 700) * env(t, 0.002, 0.5) * 2.2)
at(UNFREEZE + 0.15, fadeio(sweep(300, 1600, 1.1), 0.05, 0.1), 0.12)
for ln in TL["lines"]:
    if ln.get("icon"): at(ln["t"] + 0.02, pop(600), 0.15)
# фінал
E = S["END"]
at(E + 0.15, tone(880, 1.6, 0.002, 0.6, (1, 0.3, 0.1)), 0.08)
for f in (261.63, 329.63, 392.0, 523.25): at(E + 0.2 + (f > 400) * 0.12, tone(f, 2.4, 0.004, 0.8, (1, 0.4, 0.15)), 0.05)

# ================= МУЗИКА (позитивна) =================
beat = 60 / 124; M0, M1 = 19.3, SNAP + 0.3
notes = dict(C=261.63, D=293.66, E=329.63, F=349.23, G=392.0, A=440.0, B=493.88)
prg = [('C', 'E', 'G'), ('G', 'B', 'D'), ('A', 'C', 'E'), ('F', 'A', 'C')]
k = 0
while M0 + k * beat / 2 < M1:
    s = M0 + k * beat / 2; bar = int(k // 8) % 4; ch = prg[bar]; pat = [0, 2, 1, 2, 0, 2, 1, 2][k % 8]
    f = notes[ch[pat]] / (2 if ch[pat] in ('A', 'B') and bar in (1, 2) else 1)
    at(s, tone(f, 0.35, 0.003, 0.12, (1, 0.5, 0.25, 0.1)), 0.035, mus)
    if k % 2 == 0: n = noise(0.05); at(s + beat / 4, (n - lowpass(n, 6000)) * env(tt(0.05), 0.002, 0.012), 0.05, mus)
    if k % 4 == 0:
        if (k // 4) % 2 == 0: at(s, thud(60, 0.25), 0.2, mus)
        at(s, tone(notes[ch[0]] / 4, 0.5, 0.005, 0.25, (1, 0.3)), 0.1, mus)
    if k % 8 == 4: n = noise(0.12); at(s, (n - lowpass(n, 1500)) * env(tt(0.12), 0.001, 0.04), 0.09, mus)
    k += 1
a, b = int(S["CHAN"] * SR), int(S["EXT2"] * SR)                       # під водою — приглушено
seg = lowpass(mus[a:b], 700) * 1.5
x = np.linspace(0, 1, b - a); w = np.clip(np.minimum(x * 20, (1 - x) * 20), 0, 1)
mus[a:b] = mus[a:b] * (1 - w) + seg * w
# музика стишується під голос
ve = lowpass(np.abs(vo), 6); ve = np.clip(ve / max(1e-6, np.percentile(ve[ve > 1e-4], 60)), 0, 1)
out = np.tanh(out * 1.3) / np.tanh(1.3) * 0.75
out += mus * (1 - 0.6 * ve) + vo

out = np.tanh(out * 1.1) / np.tanh(1.1)
out *= 0.9 / max(1e-6, np.max(np.abs(out)))
out[-int(0.6 * SR):] *= np.linspace(1, 0, int(0.6 * SR))
with wave.open("sound.wav", "wb") as w_:
    w_.setnchannels(1); w_.setsampwidth(2); w_.setframerate(SR)
    w_.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
print("sound.wav", DUR, "s")
