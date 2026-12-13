"""Розкладка за голосом: python3 layout.py -> timeline.js (сцени S, репліки, ключові слова K) + talk.js."""
import json
from lines import LINES

TEMPO = 1.06
TEXT = {k: v[0] for k, v in LINES.items()}
ICON = {f"L{i}": f"i{i}" for i in range(1, 16)}
GAP = {"L2": .6, "L3": .7, "L5": .6, "L7": .5, "L9": .8, "L13": .8, "L15": .7}  # додаткові паузи перед репліками (на «вдих»/перехід)
VOW = set("аяоуюеєиіїАЯОУЮЕЄИІЇ")


def load(i):
    v = json.load(open(f"voice/{i}.json", encoding="utf-8"))
    return [(c, s / TEMPO, e / TEMPO) for c, s, e in zip(v["chars"], v["start"], v["end"])]


V = {i: load(i) for i in TEXT}
D = {i: max(e for c, s, e in V[i] if c.strip()) for i in V}


def word_at(i, w):
    s = "".join(c for c, _, _ in V[i]).lower(); k = s.find(w.lower()); assert k >= 0, (i, w); return V[i][k][1]


T, S = {}, {}
t = 1.2
for i in TEXT:
    t += GAP.get(i, 0)
    T[i] = round(t, 3); S[i] = round(t - 0.3, 3)
    t += D[i] + 0.55
S["END"] = round(t + 0.3, 3)
DUR = round(S["END"] + 4.2, 2)
S["FREEZE"] = 9999; S["UNFREEZE"] = 9999; S["SNAP"] = 9999
KW = {"DOWN": ("L1", "дон+изу"), "FLOOR": ("L1", "підл"), "PHYS": ("L2", "це ф"), "KARMA": ("L2", "к+арма"), "DIPL": ("L3", "з дипл"), "TOAST3": ("L3", "рахув"),
      "SLIDE": ("L4", "бутербр+од з"), "HALF": ("L4", "пів об+ерта -"), "ARR": ("L4", "приї"), "TALL": ("L5", "а за"), "BONK": ("L6", "розбив"), "SHORT": ("L6", "т+обто"),
      "IG": ("L7", "ч+есно"), "KIDS": ("L8", "школ"), "PCT": ("L8", "м+аслом"), "HUNGRY": ("L8", "і ніх"), "LAW": ("L9", "+якщо"), "MUR": ("L9", "м+ерфі -"),
      "STOP": ("L10", "і р+ізко"), "WRONG": ("L11", "д+атчики постав"), "ZERO": ("L11", "а д+атчики"), "QUOTE": ("L12", "+якщо"), "COMB": ("L12", "фр+азу"),
      "PZ": ("L12", "офіц"), "CAT": ("L13", "прив"), "SPIN": ("L13", "кіт зав"), "NOBEL": ("L13", "безкошт"), "CATNO": ("L13", "кіт пр"),
      "PUSH": ("L14", "штовхн"), "OVER": ("L14", "+або їж"), "NOBUT": ("L14", "+або не"), "ADULT": ("L14", "як дор"), "SUM": ("L15", "стіл"), "BON": ("L15", "смачн")}
K = {}
for k, (i, w) in KW.items():
    K[k] = round(T[i] + word_at(i, w.replace("+", "")), 3)
tl = {"duration": DUR, "tempo": TEMPO, "S": S, "K": K,
      "lines": [{"id": i, "t": T[i], "icon": ICON.get(i), "text": TEXT[i]} for i in TEXT]}
open("timeline.js", "w", encoding="utf-8").write("// згенеровано layout.py\nwindow.TL = " + json.dumps(tl, ensure_ascii=False, indent=1) + ";\n")
talk = {}
for i in TEXT:
    ch, t0 = V[i], T[i]; tx = TEXT[i]
    letters = [k for k, (c, _, _) in enumerate(ch) if c.isalnum()]; disp = [k for k, c in enumerate(tx) if c.isalnum()]
    syl = []
    for n, k in enumerate(letters):
        c, s, e = ch[k]
        if c in VOW:
            idx = disp[min(len(disp) - 1, round(n / max(1, len(letters) - 1) * (len(disp) - 1)))]
            syl.append([round(t0 + s, 3), round(t0 + max(e, s + 0.06), 3), idx])
    talk[i] = {"syl": syl, "end": round(t0 + D[i], 3)}
open("talk.js", "w", encoding="utf-8").write("window.TALK=" + json.dumps(talk, ensure_ascii=False) + ";\n")
print(json.dumps({"T": T, "K": K, "DUR": DUR}, indent=0, ensure_ascii=False))
