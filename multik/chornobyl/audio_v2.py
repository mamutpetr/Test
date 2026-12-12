"""Звук для v2: python3 audio.py -> sound.wav + talk.js (таймінги складів для губ і тексту).
Голос дядька — мультяшне «белькотіння» (голосні беруться з реального тексту репліки)."""
import json, re, wave
import numpy as np

TL = json.loads(re.search(r"\{.*\}", open("timeline_v2.js", encoding="utf-8").read(), re.S).group(0))
SR, DUR = 44100, float(TL["duration"])
N = int(SR * DUR)
out = np.zeros(N)
rnd = np.random.default_rng(7)


def at(t0, sig, gain=1.0):
    i = int(t0 * SR)
    j = min(N, i + len(sig))
    if j > i:
        out[i:j] += sig[: j - i] * gain


def tt(d):
    return np.arange(int(d * SR)) / SR


def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    k = (1 - a) * a ** np.arange(int(SR * 5 / cutoff) + 8)
    return np.convolve(x, k)[: len(x)]


def env(t, a, d):
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


def noise(d):
    return rnd.uniform(-1, 1, int(d * SR))


def tone(f, d, a=0.005, dec=0.3, harm=(1, 0.3, 0.1)):
    t = tt(d)
    return sum(h * np.sin(2 * np.pi * f * (i + 1) * t) for i, h in enumerate(harm)) * env(t, a, dec)


def thud(f=70, d=0.35):
    t = tt(d)
    return np.sin(2 * np.pi * f * t * (1 - 0.4 * t)) * env(t, 0.003, 0.09) + 0.3 * lowpass(noise(d), 900) * env(t, 0.001, 0.03)


def click(d=0.03):
    t = tt(d)
    n = noise(d)
    return (n - lowpass(n, 2500)) * env(t, 0.0005, 0.006)


def pop(f=500):
    t = tt(0.12)
    return np.sin(2 * np.pi * (f * t + 900 * t * t)) * env(t, 0.002, 0.03)


def sweep(f0, f1, d, shape=np.sin):
    t = tt(d)
    f = f0 * (f1 / f0) ** (t / d)
    return shape(2 * np.pi * np.cumsum(f) / SR)


def whoosh(d=0.45, lo=300, hi=1800):
    t = tt(d)
    n = noise(d)
    return (lowpass(n, hi) - lowpass(n, lo)) * np.sin(np.pi * t / d) ** 2


# ---------- голос ----------
VOW = {'а': (800, 1250), 'я': (780, 1450), 'о': (520, 900), 'у': (340, 760), 'ю': (340, 1100),
       'е': (540, 1750), 'є': (540, 1850), 'и': (430, 1650), 'і': (310, 2250), 'ї': (310, 2250)}


def voice(vowel, d, f0a, f0b, nasal=0.0):
    t = tt(d)
    f0 = f0a + (f0b - f0a) * t / d
    f0 = f0 * (1 + 0.012 * np.sin(2 * np.pi * 5.5 * t))
    ph = np.cumsum(f0) / SR
    F1, F2 = VOW[vowel]
    sig = np.zeros_like(t)
    for k in range(1, int(4200 / f0a)):
        fk = k * f0a
        a = np.exp(-((fk - F1) / 150) ** 2) + 0.55 * np.exp(-((fk - F2) / 230) ** 2) + 0.12 / k + 0.05 * np.exp(-((fk - 2900) / 300) ** 2)
        sig += a * np.sin(2 * np.pi * k * ph)
    e = np.minimum(1, t / 0.012) * np.minimum(1, (d - t) / 0.02)
    # приголосний на початку складу
    c = lowpass(noise(d), 4000) - lowpass(noise(d), 1200)
    ce = np.exp(-t / 0.012) * (rnd.uniform(0.2, 0.9))
    return sig * e / 2.2 + c * ce * 0.6


talk = {}
for li, ln in enumerate(TL["lines"]):
    t = ln["t"]
    txt = ln["text"]
    syl = []
    vows = [i for i, ch in enumerate(txt) if ch.lower() in VOW]
    nv = max(1, len(vows))
    q = txt.rstrip().endswith("?")
    ex = "!" in txt
    base = 172 if ex else 160
    for i, ch in enumerate(txt):
        lc = ch.lower()
        if lc in VOW:
            d = 0.078 + 0.02 * rnd.random()
            k = len(syl) / nv
            f0 = base * (1 + 0.08 * np.sin(len(syl) * 1.7)) * (1 - 0.1 * k)
            if q and k > 0.75:
                f0 *= 1 + 0.5 * (k - 0.75) / 0.25
            if ch.isupper() and txt[max(0, i - 1)].isupper():
                f0 *= 1.25
            at(t, voice(lc, d, f0, f0 * 0.97), 0.34)
            syl.append([round(t, 3), round(t + d, 3), i])
            t += d + 0.012
        elif ch in ",:—–-":
            t += 0.13
        elif ch in ".!?…=+":
            t += 0.26
    talk[ln["id"]] = {"syl": syl, "end": round(t, 3)}
with open("talk_v2.js", "w", encoding="utf-8") as f:
    f.write("window.TALK=" + json.dumps(talk, ensure_ascii=False) + ";\n")

# ---------- ХОЛОДНЕ ВІДКРИТТЯ: лише звуки ----------
t = tt(13.0)
at(0, (np.sin(2 * np.pi * 55 * t) + 0.5 * np.sin(2 * np.pi * 110.4 * t)) * (0.03 + 0.05 * (t / 13) ** 2) * np.minimum(1, t / 1.2))
for i in range(13):                                    # цвіркуни
    at(0.2 + i * 0.3 + (i % 3) * 0.05, tone(4300, 0.06, 0.003, 0.015, (1,)), 0.012)
for s in (5, 6, 7):                                    # годинник
    at(s, click(), 0.28)
for s, f in ((4.4, 1250), (6.6, 1500), (7.2, 1100)):  # пульт
    at(s, tone(f, 0.09, 0.002, 0.03, (1,)), 0.05)
at(5.15, voice('а', 0.75, 150, 95) * np.linspace(0.3, 1, int(0.75 * SR)), 0.3)   # позіхання
at(7.9, sweep(600, 90, 1.8) * np.minimum(1, tt(1.8) / 0.1), 0.07)                 # потужність падає
for s in (9.8, 10.1, 10.4):
    at(s, tone(880, 0.12, 0.002, 0.05, (1, 0.2)), 0.1)
at(10.85, whoosh(0.7, 200, 1200), 0.18)               # рука
at(11.75, thud(55, 0.3), 0.35); at(12.0, thud(55, 0.3), 0.3)                    # серце
at(12.2, click(0.05), 0.7); at(12.2, thud(160, 0.15), 0.35)                       # КЛАЦ
s, i = 12.3, 0
while s < 13.0:
    tq = tt(0.25)
    at(s, np.tanh(3 * np.sin(2 * np.pi * (640 if i % 2 == 0 else 880) * tq)) * np.minimum(1, tq / 0.01), 0.05)
    s += 0.25; i += 1
at(12.3, lowpass(noise(0.7), 160) * np.linspace(0, 1.5, int(0.7 * SR)))

# спалах і тиша
at(13.0, (noise(0.4) - lowpass(noise(0.4), 3000)) * env(tt(0.4), 0.001, 0.08), 0.6)
at(13.0, thud(45, 0.8), 0.7)
t = tt(2.2)
at(13.2, np.sin(2 * np.pi * 3400 * t) * 0.02 * np.minimum(1, t / 0.2) * np.maximum(0, 1 - t / 2.2))

# БАБАХ
t = tt(3.0)
boom = np.sin(2 * np.pi * np.cumsum(55 * np.exp(-t * 0.8) + 22) / SR) * env(t, 0.004, 0.9)
blast = lowpass(noise(3.0), 700) * env(t, 0.002, 0.6) * 3
crack = (noise(3.0) - lowpass(noise(3.0), 1500)) * env(t, 0.001, 0.15)
mix = boom * 0.9 + blast * 0.8 + crack * 0.35
cut = int((16.0 - 15.2) * SR)                          # обрізаємо в мить «стоп-часу»
mix[cut:] *= np.exp(-np.arange(len(mix) - cut) / (0.05 * SR))
at(15.2, mix)

# ---------- СТОП-ЧАС ----------
at(16.0, sweep(500, 35, 1.0) * env(tt(1.0), 0.005, 0.5), 0.4)
at(16.0, whoosh(1.0, 80, 600), 0.35)
t = tt(39.0)
at(16.0, (np.sin(2 * np.pi * 41 * t) + 0.4 * np.sin(2 * np.pi * 61.7 * t)) * 0.035 * np.minimum(1, t / 1.0) * np.minimum(1, (39 - t) / 0.3))
at(17.9, whoosh(0.4, 600, 4000), 0.15)                # люк відсувається
for f in (523, 1307, 2210, 3270):                     # дзвін металу
    at(18.3, tone(f, 0.6, 0.001, 0.15, (1,)), 0.05)
at(19.2, sweep(220, 660, 0.25) * env(tt(0.25), 0.005, 0.12), 0.18)  # «буп» — виліз

# ---------- МУЗИКА (позитивна), поки говорить дядько ----------
bpm = 124
beat = 60 / bpm
M0, M1 = 19.4, 54.7
notes = dict(C=261.63, D=293.66, E=329.63, F=349.23, G=392.0, A=440.0, B=493.88)
prog_ = [('C', 'E', 'G'), ('G', 'B', 'D'), ('A', 'C', 'E'), ('F', 'A', 'C')]
k = 0
while M0 + k * beat / 2 < M1:
    s = M0 + k * beat / 2
    bar = int(k // 8) % 4
    ch = prog_[bar]
    pat = [0, 2, 1, 2, 0, 2, 1, 2][k % 8]
    f = notes[ch[pat]] * (1 if pat != 0 else 1)
    if ch[pat] in ('A', 'B') and bar in (1, 2):
        f /= 2
    at(s, tone(f, 0.35, 0.003, 0.12, (1, 0.5, 0.25, 0.1)), 0.035)   # «укулеле»
    if k % 2 == 0:
        n = noise(0.05)
        at(s + beat / 4, (n - lowpass(n, 6000)) * env(tt(0.05), 0.002, 0.012), 0.05)  # шейкер
    if k % 4 == 0:
        at(s, thud(60, 0.25), 0.2 if (k // 4) % 2 == 0 else 0.0)    # бочка
        at(s, tone(notes[ch[0]] / 4, 0.5, 0.005, 0.25, (1, 0.3)), 0.1)  # бас
    if k % 8 == 4:
        n = noise(0.12)
        at(s, (n - lowpass(n, 1500)) * env(tt(0.12), 0.001, 0.04), 0.09)  # клап
    k += 1

# біг: швидкий тупіт
s = 24.5
while s < 49.5:
    at(s, thud(150 + 30 * rnd.random(), 0.06), 0.06)
    s += 0.11
# іконки
for ln in TL["lines"]:
    if ln.get("icon"):
        at(ln["t"] + 0.02, pop(600), 0.15)

# клацання пальцями, розмороження, полетів
at(54.7, (noise(0.05) - lowpass(noise(0.05), 2000)) * env(tt(0.05), 0.0005, 0.008), 0.9)
at(54.45, whoosh(0.55, 200, 3000)[::-1], 0.3)
t = tt(3.0)
boom2 = np.sin(2 * np.pi * np.cumsum(50 * np.exp(-t * 0.8) + 22) / SR) * env(t, 0.004, 0.8)
at(55.0, boom2 * 0.9 + lowpass(noise(3.0), 700) * env(t, 0.002, 0.5) * 2.2)
at(55.15, sweep(300, 1600, 1.1, lambda p: np.sin(p)) * np.minimum(1, tt(1.1) / 0.05) * np.minimum(1, (1.1 - tt(1.1)) / 0.1), 0.12)

# фінал
at(57.15, tone(880, 1.6, 0.002, 0.6, (1, 0.3, 0.1)), 0.08)
for f in (261.63, 329.63, 392.0, 523.25):
    at(57.2 + (f > 400) * 0.12, tone(f, 2.2, 0.004, 0.8, (1, 0.4, 0.15)), 0.05)

out = np.tanh(out * 1.3) / np.tanh(1.3)
out *= 0.9 / max(1e-6, np.max(np.abs(out)))
out[-int(0.6 * SR):] *= np.linspace(1, 0, int(0.6 * SR))
with wave.open("sound.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
print("sound.wav + talk.js", DUR, "s")
