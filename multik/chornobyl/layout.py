"""Розкладка за голосом: python3 layout.py -> timeline.js (сцени, репліки, ключові слова) + talk.js (губи й друк тексту).
Береться справжня тривалість кожної репліки з voice/*.json (ElevenLabs), прискорення TEMPO.
"""
import json, re

TEMPO = 1.1          # голос трохи пришвидшено (atempo у audio.py)
LINES = [
    ("L1", None,    "Ого… Стоп-кадр!"),
    ("L2", None,    "А чому ж так сталося? А давайте розберемося!"),
    ("L3", "test",  "Тієї ночі робили тест: чи покрутить турбіна насоси, якщо зникне світло."),
    ("L4", "gauge", "Тест відклали на 10 годин, і потужність реактора впала майже до нуля."),
    ("L5", "rods",  "Щоб її підняти, витягли майже всі стрижні-«гальма». Сміливо… занадто сміливо."),
    ("L6", "cycle", "А в реакторі РБМК була вада: більше пари — сильніша реакція. Педаль газу, що тисне сама себе!"),
    ("L7", "tip",   "Тиснуть АЗ-5, щоб заглушити. Але графітові кінчики стрижнів спершу *ПРИСКОРИЛИ* реакцію!"),
    ("L8", "sum",   "Отже: погана конструкція + людські помилки = ось це все."),
    ("L9", None,    "Ну що… відмерзаємо?"),
]
VOW = set("аяоуюеєиіїАЯОУЮЕЄИІЇ")


def load(i):
    v = json.load(open(f"voice/{i}.json", encoding="utf-8"))
    # прибрати теги [..] з вирівнювання
    keep, depth = [], 0
    for c, s, e in zip(v["chars"], v["start"], v["end"]):
        if c == "[": depth += 1
        if depth == 0: keep.append((c, s / TEMPO, e / TEMPO))
        if c == "]": depth -= 1
    return keep


def dur(ch):
    sp = [x for x in ch if x[0].strip()]
    return sp[0][1], sp[-1][2]


def word_at(ch, word):
    s = "".join(c for c, _, _ in ch)
    k = s.find(word)
    assert k >= 0, word
    return ch[k][1]


V = {i: load(i) for i, _, _ in LINES}
D = {i: dur(V[i])[1] for i in V}   # кінець мовлення від початку файлу
S, T = {}, {}
S["FREEZE"] = 17.6
T["L1"] = 19.3
T["L2"] = T["L1"] + D["L1"] + 0.25
S["TURB"] = T["L2"] + D["L2"] + 0.55
seq = [("TURB", "L3", "CR2", 5.6), ("CR2", "L4", "HALL", 5.6), ("HALL", "L5", "CHAN", 6.0),
       ("CHAN", "L6", "ROD", 6.0), ("ROD", "L7", "EXT2", 6.4)]
for a, l, b, mn in seq:
    T[l] = S[a] + 0.5
    S[b] = max(T[l] + D[l] + 0.45, S[a] + mn)
T["L8"] = S["EXT2"] + 0.6
T["L9"] = T["L8"] + D["L8"] + 0.4
S["SNAP"] = T["L9"] + D["L9"] + 0.15
S["UNFREEZE"] = S["SNAP"] + 0.6
S["END"] = S["UNFREEZE"] + 1.9
DUR = round(S["END"] + 3.6, 2)
# ключові слова -> абсолютний час (для рухів камери і звуку)
K = {
    "GO": T["L2"] + word_at(V["L2"], "давайте"),
    "PEDAL": T["L6"] + word_at(V["L6"], "Педаль"),
    "FAST": T["L7"] + word_at(V["L7"], "ПРИСКОРИЛИ"),
    "BRAVE": T["L5"] + word_at(V["L5"], "занадто"),
    "ALL": T["L8"] + word_at(V["L8"], "ось"),
}
S = {k: round(v, 3) for k, v in S.items()}
K = {k: round(v, 3) for k, v in K.items()}

tl = {"duration": DUR, "tempo": TEMPO, "S": S, "K": K,
      "lines": [{"id": i, "t": round(T[i], 3), "icon": ic, "text": tx} for i, ic, tx in LINES]}
with open("timeline.js", "w", encoding="utf-8") as f:
    f.write("// згенеровано layout.py — не редагувати вручну\nwindow.TL = " + json.dumps(tl, ensure_ascii=False, indent=1) + ";\n")

talk = {}
for i, _, tx in LINES:
    ch, t0 = V[i], T[i]
    letters = [k for k, (c, _, _) in enumerate(ch) if c.isalnum()]
    disp_letters = [k for k, c in enumerate(tx) if c.isalnum()]
    syl = []
    for n, k in enumerate(letters):
        c, s, e = ch[k]
        if c in VOW:
            idx = disp_letters[min(len(disp_letters) - 1, round(n / max(1, len(letters) - 1) * (len(disp_letters) - 1)))]
            syl.append([round(t0 + s, 3), round(t0 + max(e, s + 0.06), 3), idx])
    talk[i] = {"syl": syl, "end": round(t0 + D[i], 3)}
with open("talk.js", "w", encoding="utf-8") as f:
    f.write("window.TALK=" + json.dumps(talk, ensure_ascii=False) + ";\n")
print(json.dumps({"S": S, "K": K, "T": {k: round(v, 2) for k, v in T.items()}, "DUR": DUR}, indent=1))
