"""Звук для v3: python3 audio.py -> sound.wav + talk.js (таймінги складів для губ і тексту)."""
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


# ---------- голос дядька ----------
VOW = {'а': (800, 1250), 'я': (780, 1450), 'о': (520, 900), 'у': (340, 760), 'ю': (340, 1100),
       'е': (540, 1750), 'є': (540, 1850), 'и': (430, 1650), 'і': (310, 2250), 'ї': (310, 2250)}


def voice(vowel, d, f0a, f0b):
    t = tt(d)
    f0 = (f0a + (f0b - f0a) * t / d) * (1 + 0.012 * np.sin(2 * np.pi * 5.5 * t))
    ph = np.cumsum(f0) / SR
    F1, F2 = VOW[vowel]
    sig = np.zeros_like(t)
    for k in range(1, int(4200 / f0a)):
        fk = k * f0a
        a = np.exp(-((fk - F1) / 150) ** 2) + 0.55 * np.exp(-((fk - F2) / 230) ** 2) + 0.12 / k + 0.05 * np.exp(-((fk - 2900) / 300) ** 2)
        sig += a * np.sin(2 * np.pi * k * ph)
    e = np.minimum(1, t / 0.012) * np.minimum(1, (d - t) / 0.02)
    c = band(noise(d), 1200, 4000) * np.exp(-t / 0.012) * rnd.uniform(0.2, 0.9)
    return sig * e / 2.2 + c * 0.6


talk = {}
for ln in TL["lines"]:
    t = ln["t"]; txt = ln["text"]; syl = []
    nv = max(1, sum(ch.lower() in VOW for ch in txt))
    q = txt.rstrip().endswith("?"); base = 172 if "!" in txt else 160
    under = 39.2 <= t < 50.0           # у масці під водою — приглушено
    for i, ch in enumerate(txt):
        lc = ch.lower()
        if lc in VOW:
            d = 0.078 + 0.02 * rnd.random(); k = len(syl) / nv
            f0 = base * (1 + 0.08 * np.sin(len(syl) * 1.7)) * (1 - 0.1 * k)
            if q and k > 0.75: f0 *= 1 + 0.5 * (k - 0.75) / 0.25
            if ch.isupper() and txt[max(0, i - 1)].isupper(): f0 *= 1.25
            v = voice(lc, d, f0, f0 * 0.97)
            if under: v = lowpass(v, 1100) * 1.6
            at(t, v, 0.34)
            syl.append([round(t, 3), round(t + d, 3), i]); t += d + 0.012
        elif ch in ",:—–-": t += 0.13
        elif ch in ".!?…=+": t += 0.26
    talk[ln["id"]] = {"syl": syl, "end": round(t, 3)}
with open("talk.js", "w", encoding="utf-8") as f:
    f.write("window.TALK=" + json.dumps(talk, ensure_ascii=False) + ";\n")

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
at(17.6, sweep(500, 35, 1.0) * env(tt(1.0), 0.005, 0.5), 0.4); at(17.6, whoosh(1.0, 80, 600), 0.35)
t = tt(38.0)
at(17.6, fadeio((np.sin(2 * np.pi * 41 * t) + 0.4 * np.sin(2 * np.pi * 61.7 * t)) * 0.03, 1.0, 0.3))
at(18.3, whoosh(0.35, 600, 4000), 0.15); at(18.6, metal(523, 0.7), 0.06); at(19.1, sweep(220, 660, 0.25) * env(tt(0.25), 0.005, 0.12), 0.18)

# свипи-переходи
for s in (23.2, 28.6, 33.8, 44.6, 50.0): at(s - 0.2, whoosh(0.45, 400, 5000), 0.32)
at(39.0, whoosh(0.4, 300, 3000), 0.25); at(39.2, band(noise(0.8), 200, 3000) * env(tt(0.8), 0.003, 0.25), 0.4)  # «бульк» у канал

# машинний зал: турбіна на вибігу + біг
t = tt(5.4); f = 420 * np.exp(-t * 0.18)
at(23.2, fadeio((np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * 0.03 + band(noise(5.4), 80, 500) * 0.05, 0.1, 0.2))
s = 23.45
while s < 27.7: at(s, thud(150 + 30 * rnd.random(), 0.06), 0.07); s += 0.11
# пультова 2: годинник шалено крутиться
at(28.6, hum(5.2, 100, 0.02))
s = 28.9
while s < 31.6: at(s, click(0.02), 0.2); s += max(0.035, 0.16 - (s - 28.9) * 0.06)
# центральний зал: стрижні вистрибують, луна
RODX = [960 + i * 40 * (.75 + .25 * (j + 7) / 14) for i, j in [(-11, -3), (-7, 4), (-3, -5), (1, 2), (5, -2), (9, 5), (12, 0), (-14, 1)]]
lts = np.linspace(0, 5.4, 5400)
ux = 280 + (1650 - 280) * (lambda p: p * p * (3 - 2 * p))(np.clip((lts - 0.5) / 4.1, 0, 1))
for x in RODX:
    k = np.argmax(ux >= x - 40)
    if ux[k] >= x - 40:
        s0 = 33.8 + lts[k]
        at(s0, thud(85, 0.35), 0.3); at(s0 + 0.15, metal(310, 0.9), 0.05); at(s0 + 0.4, metal(310, 0.9), 0.02)
s = 34.3
while s < 38.4: at(s, thud(140 + 30 * rnd.random(), 0.07), 0.06); s += 0.11
at(33.8, hum(5.4, 60, 0.015))
# канал: бульбашки густішають, гул води
s = 39.3
while s < 44.6:
    q = (s - 39.2) / 5.4; at(s, pop(250 + rnd.uniform(0, 500)), 0.05 + 0.06 * q); s += rnd.uniform(0.03, 0.2) * (1.2 - q)
at(39.2, fadeio(lowpass(noise(5.4), 300) * np.linspace(0.6, 1.4, int(5.4 * SR)) * 0.5, 0.2, 0.2))
# стрижень: механізм, спалах реакції
d = 2.4; t = tt(d); at(44.8, band(noise(d), 500, 1600) * 0.12 + sweep(90, 70, d) * 0.04)
at(46.9, thud(40, 1.2), 0.7); at(46.9, sweep(80, 400, 2.6, lambda p: np.tanh(2 * np.sin(p))) * np.linspace(0.02, 0.18, int(2.6 * SR)))
at(46.9, lowpass(noise(3.0), 150) * np.linspace(0.5, 2.2, int(3.0 * SR)))
# екстер'єр: клацання, розмороження, полетів
at(55.3, band(noise(0.05), 2000, 9000) * env(tt(0.05), 0.0005, 0.008), 0.9)
at(55.05, whoosh(0.55, 200, 3000)[::-1], 0.3)
t = tt(3.0)
at(55.6, np.sin(2 * np.pi * np.cumsum(50 * np.exp(-t * 0.8) + 22) / SR) * env(t, 0.004, 0.8) * 0.9 + lowpass(noise(3.0), 700) * env(t, 0.002, 0.5) * 2.2)
at(55.75, fadeio(sweep(300, 1600, 1.1), 0.05, 0.1), 0.12)
for ln in TL["lines"]:
    if ln.get("icon"): at(ln["t"] + 0.02, pop(600), 0.15)
# фінал
at(57.55, tone(880, 1.6, 0.002, 0.6, (1, 0.3, 0.1)), 0.08)
for f in (261.63, 329.63, 392.0, 523.25): at(57.6 + (f > 400) * 0.12, tone(f, 2.4, 0.004, 0.8, (1, 0.4, 0.15)), 0.05)

# ================= МУЗИКА (позитивна) =================
beat = 60 / 124; M0, M1 = 19.2, 55.3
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
a, b = int(39.2 * SR), int(50.0 * SR)                       # під водою — приглушено
seg = lowpass(mus[a:b], 700) * 1.5
x = np.linspace(0, 1, b - a); w = np.clip(np.minimum(x * 20, (1 - x) * 20), 0, 1)
mus[a:b] = mus[a:b] * (1 - w) + seg * w
out += mus

out = np.tanh(out * 1.3) / np.tanh(1.3)
out *= 0.9 / max(1e-6, np.max(np.abs(out)))
out[-int(0.6 * SR):] *= np.linspace(1, 0, int(0.6 * SR))
with wave.open("sound.wav", "wb") as w_:
    w_.setnchannels(1); w_.setsampwidth(2); w_.setframerate(SR)
    w_.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
print("sound.wav + talk.js", DUR, "s")
