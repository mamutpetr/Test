"""Синтез звукової доріжки (без семплів): python3 audio.py -> sound.wav"""
import numpy as np, wave

SR, DUR = 44100, 38.0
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


def tone(f, d, a=0.005, dec=0.3, harm=(1, 0.3, 0.1)):
    t = tt(d)
    return sum(h * np.sin(2 * np.pi * f * (i + 1) * t) for i, h in enumerate(harm)) * env(t, a, dec)


def noise(d):
    return rnd.uniform(-1, 1, int(d * SR))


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


def whoosh(d=0.45):
    t = tt(d)
    e = np.sin(np.pi * t / d) ** 2
    n = noise(d)
    return (lowpass(n, 1800) - lowpass(n, 300)) * e


# --- музика: тиха перебірна мелодія (Am-F-C-G), до сирени ---
notes = {'A': 220, 'C': 261.63, 'E': 329.63, 'F': 174.61, 'G': 196.0, 'B': 246.94, 'D': 293.66}
chords = [['A', 'C', 'E'], ['F', 'A', 'C'], ['C', 'E', 'G'], ['G', 'B', 'D']]
step = 0.3
for k in range(int(25.0 / step)):
    ch = chords[(k // 8) % 4]
    pat = [0, 1, 2, 1, 0, 2, 1, 2][k % 8]
    f = notes[ch[pat]] * (2 if k % 8 in (2, 5) else 1)
    g = 0.055 * min(1, k * step / 1.5) * (0.6 if 9.5 < k * step < 20 else 1)
    at(k * step, tone(f, 0.9, 0.004, 0.35, (1, 0.45, 0.2, 0.08)), g)
    if k % 8 == 0:
        at(k * step, tone(notes[ch[0]] / 2, 2.4, 0.01, 0.9, (1, 0.2)), 0.05)

# --- гул станції, наростає ---
t = tt(29.5)
drone = (np.sin(2 * np.pi * 55 * t) + 0.5 * np.sin(2 * np.pi * 110.4 * t) + 0.25 * np.sin(2 * np.pi * 82.5 * t))
at(0, drone * (0.02 + 0.07 * (t / 29.5) ** 2) * np.minimum(1, t / 1.5))

# S1 ніч: цвіркуни + годинник
for i in range(14):
    c = tone(4300, 0.06, 0.003, 0.015, (1,))
    at(0.2 + i * 0.31 + (i % 3) * 0.05, c, 0.012)
for s in (1, 2, 3):
    at(s, click(), 0.25)

# переходи
for b in (4.5, 9.5, 14.5, 20, 25, 33):
    at(b - 0.25, whoosh(), 0.12)

# S2: пульт, бульбашка-думка, турбіна
for s, f in ((5.0, 1250), (6.1, 1500), (7.3, 1100), (8.5, 1400)):
    at(s, tone(f, 0.09, 0.002, 0.03, (1,)), 0.05)
at(5.2, pop(420), 0.25)
t = tt(4.3)
spd = np.clip((7 - 1.1 * t) / 7, 0.15, 1)
ph = np.cumsum(140 * spd) / SR
at(5.2, (np.sin(2 * np.pi * ph) + 0.4 * np.sin(4 * np.pi * ph)) * 0.04 * np.minimum(1, t / 0.4) * np.minimum(1, (4.3 - t) / 0.3))

# S3: годинник крутиться, потужність падає, писк
tk = 9.6
while tk < 11.5:
    at(tk, click(), 0.18)
    tk += max(0.05, 0.22 - (tk - 9.6) * 0.09)
t = tt(2.3)
f = 600 * (90 / 600) ** (t / 2.3)
at(10.4, np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.07 * np.minimum(1, t / 0.1))
for s in (12.9, 13.3, 13.7, 14.1):
    at(s, tone(880, 0.12, 0.002, 0.05, (1, 0.2)), 0.09)

# S4: стрижні виїжджають + штамп
for k in range(8):
    s = 14.5 + 0.55 + k * 0.4
    at(s + 0.05, thud(95, 0.3), 0.22)
    at(s + 0.38, click(0.04), 0.3)
at(18.7, thud(55, 0.6), 0.55)
at(18.7, lowpass(noise(0.25), 3000) * env(tt(0.25), 0.001, 0.05), 0.35)

# S5: бульбашки частішають
s = 20.2
while s < 25:
    q = (s - 20) / 5
    at(s, pop(300 + rnd.uniform(0, 600)), 0.06 + 0.05 * q)
    s += rnd.uniform(0.05, 0.3) * (1.2 - q)
t = tt(5)
at(20, np.sin(2 * np.pi * np.cumsum(70 + 40 * t / 5) / SR) * 0.05 * (t / 5))

# S6: кроки, кнопка, сирена, гул наростає
for i in range(4):
    at(25.12 + i * 0.17, thud(120, 0.12), 0.12)
at(26.0, click(0.05), 0.6)
at(26.0, thud(160, 0.15), 0.3)
s = 26.1
i = 0
while s < 29.5:
    f = 640 if i % 2 == 0 else 880
    tt_ = tt(0.3)
    sq = np.tanh(3 * np.sin(2 * np.pi * f * tt_))
    at(s, sq * np.minimum(1, tt_ / 0.01) * np.minimum(1, (0.3 - tt_) / 0.01), 0.045)
    s += 0.3
    i += 1
t = tt(3.4)
at(26.1, lowpass(noise(3.4), 160) * (t / 3.4) ** 2 * 1.6)

# S7: вибух
t = tt(3.4)
boom = np.sin(2 * np.pi * np.cumsum(55 * np.exp(-t * 0.8) + 22) / SR) * env(t, 0.004, 0.9)
blast = lowpass(noise(3.4), 700) * env(t, 0.002, 0.6) * 3
crack = (noise(3.4) - lowpass(noise(3.4), 1500)) * env(t, 0.001, 0.15)
at(29.5, boom * 0.9 + blast * 0.8 + crack * 0.35)
for i in range(30):
    at(29.7 + rnd.uniform(0, 1.8), click(0.03), rnd.uniform(0.05, 0.2))
t = tt(3.2)
at(29.8, np.sin(2 * np.pi * 3600 * t) * 0.018 * np.minimum(1, t / 0.3) * np.maximum(0, 1 - t / 3.2))

# S8: висновок
for s, f in ((33.2, 520), (33.8, 700), (34.25, 600), (34.85, 760)):
    at(s, pop(f), 0.22)
at(35.3, thud(60, 0.5), 0.45)
for f in (220, 261.63, 329.63, 110):
    t = tt(4.6)
    at(33.2, np.sin(2 * np.pi * f * t) * 0.03 * np.minimum(1, t / 1.0) * np.minimum(1, (4.6 - t) / 1.2))
at(36.4, tone(880, 1.4, 0.002, 0.5, (1, 0.3, 0.1)), 0.07)

# мастер: обмеження і fade
out = np.tanh(out * 1.4) / np.tanh(1.4)
out *= 0.9 / max(1e-6, np.max(np.abs(out)))
fade = np.ones(N)
fade[-int(0.6 * SR):] = np.linspace(1, 0, int(0.6 * SR))
out *= fade
pcm = (np.clip(out, -1, 1) * 32767).astype(np.int16)
with wave.open('sound.wav', 'wb') as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print('sound.wav', DUR, 's')
