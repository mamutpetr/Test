"""Звук для 10-секундних демо стилів: легкий біт + шуми під однаковий таймінг. python3 audio10.py -> demo.wav"""
import wave, numpy as np
SR, DUR = 44100, 10.0; N = int(SR * DUR); out = np.zeros(N); mus = np.zeros(N); rnd = np.random.default_rng(3)
def at(t0, s, g=1.0, b=None):
    b = out if b is None else b; i = int(t0 * SR); j = min(N, i + len(s))
    if j > i >= 0: b[i:j] += s[: j - i] * g
tt = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rnd.uniform(-1, 1, int(d * SR))
env = lambda t, a, d: np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def lowpass(x, c):
    a = np.exp(-2 * np.pi * c / SR); k = (1 - a) * a ** np.arange(int(SR * 5 / c) + 8); return np.convolve(x, k)[: len(x)]
band = lambda x, lo, hi: lowpass(x, hi) - lowpass(x, lo)
def tone(f, d, a=.005, dec=.3, h=(1, .3, .1)):
    t = tt(d); return sum(g * np.sin(2 * np.pi * f * (i + 1) * t) for i, g in enumerate(h)) * env(t, a, dec)
def sweep(f0, f1, d):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def whoosh(d, lo=300, hi=3000):
    t = tt(d); return band(noise(d), lo, hi) * np.sin(np.pi * t / d) ** 2
def rhodes(f, d):
    t = tt(d); ph = 2 * np.pi * f * t; return np.sin(ph + 1.2 * np.exp(-t * 6) * np.sin(ph)) * env(t, .006, d * .45)
NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)
beat = 60 / 100; CH = [(48, [64, 67, 71, 74]), (45, [64, 67, 69, 72]), (50, [65, 69, 72, 74]), (43, [65, 67, 71, 74])]
for b in range(int(DUR / beat)):
    s = b * beat; root, ch = CH[(b // 4) % 4]; p = b % 4; sw = beat * .58
    if p == 0:
        for k, m in enumerate(ch): at(s + k * .012, rhodes(NOTE(m), beat * 3.8), .025, mus)
    if p in (0, 2): at(s, tone(NOTE(root - 12), beat * 1.5, .01, .5, (1, .35)), .1, mus); at(s, sweep(90, 45, .25) * env(tt(.25), .002, .08), .2, mus)
    if p in (1, 3): at(s, band(noise(.12), 1500, 6000) * env(tt(.12), .001, .025), .1, mus)
    for k in (0, 1): n = noise(.04); at(s + k * sw, (n - lowpass(n, 7000)) * env(tt(.04), .002, .01), .02, mus)
mus[int(2.0 * SR):int(3.0 * SR)] *= np.linspace(1, .25, int(1.0 * SR))          # уповільнене падіння — музика стихає
mus[int(3.0 * SR):int(3.8 * SR)] *= .25; mus[int(3.8 * SR):int(4.3 * SR)] *= np.linspace(.25, 1, int(.5 * SR))
# шуми
for i in range(6): at(.1 + i * .18, band(noise(.12), 1500, 5000) * np.sin(np.pi * tt(.12) / .12), .05)   # ніж
t = tt(1.1); at(1.0, band(noise(1.1), 200, 1500) * (.6 + .4 * np.sin(2 * np.pi * 30 * t)) * np.sin(np.pi * t / 1.1), .25)  # пропелер
at(1.35, band(noise(.6), 300, 1500) * np.sin(np.pi * tt(.6) / .6), .12)       # ковзає
at(2.0, whoosh(1.0, 200, 1500), .25); at(2.0, sweep(700, 250, 1.0) * env(tt(1.0), .02, .5), .03)
d = .35; t = tt(d); at(3.0, lowpass(noise(d), 1400) * env(t, .002, .05), .9); at(3.0, np.sin(2 * np.pi * 110 * t * (1 - .6 * t)) * env(t, .002, .06), .6)
for f in (880, 660): at(3.8 + (f < 800) * .14, tone(f, .15, .002, .05, (1, .5)), .08)        # «ой» робота
at(5.2, sweep(400, 1600, .5) * env(tt(.5), .01, .3), .04)                              # голограма
for i, f in enumerate((523.25, 659.25, 783.99)): at(6.8 + i * .1, tone(f, .8, .003, .3, (1, .4)), .06)
at(7.6, sweep(500, 300, .6) * env(tt(.6), .01, .3), .05)                               # «ехх»
at(8.2, whoosh(.4, 400, 5000), .3)
for i, f in enumerate((783.99, 1046.5, 1318.5)): at(8.3 + i * .12, tone(f, 1.2, .003, .4, (1, .3)), .07)
out = np.tanh(out * 1.2) / np.tanh(1.2) + mus * 1.4
out *= .9 / np.max(np.abs(out)); out[-int(.3 * SR):] *= np.linspace(1, 0, int(.3 * SR))
with wave.open("demo.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
print("demo.wav")
