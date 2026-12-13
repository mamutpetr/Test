"""Голос диктора через ElevenLabs: python3 tts.py [voice_id] [model]
Для кожної репліки з timeline.js -> voice/<id>.mp3 + voice/<id>.json (таймінги букв).
Ключ підставляє проксі середовища (заголовок xi-api-key), тут лише заглушка.
Кеш: якщо текст/голос/модель не змінились — повторно не генерує.
"""
import base64, hashlib, json, os, re, subprocess, sys

VOICE = sys.argv[1] if len(sys.argv) > 1 else "IKne3meq5aSn9XLyUdCD"  # Charlie
MODEL = sys.argv[2] if len(sys.argv) > 2 else "eleven_v3"
KEY = os.environ.get("ELEVENLABS_API_KEY", "proxy-injected")
OUT = os.environ.get("VOICE_DIR", "voice")

# як читати (для озвучки), якщо відрізняється від тексту в бульбашці
SPOKEN = {
    "L1": "[surprised] Ого… Стоп-кадр!",
    "L2": "[curious] А чому ж так сталося? [excited] А давайте розберемося!",
    "L3": "Тієї ночі робили тест: чи покрутить турбіна насоси, якщо зникне світло.",
    "L4": "Тест відклали на десять годин, і потужність реактора впала майже до нуля.",
    "L5": "Щоб її підняти, витягли майже всі стрижні-гальма. Сміливо… [sarcastic] занадто сміливо.",
    "L6": "А в реакторі Ер-Бе-Ем-Ка була вада: більше пари — сильніша реакція. [laughs] Педаль газу, що тисне сама себе!",
    "L7": "Тиснуть А-З-п'ять, щоб заглушити. Але графітові кінчики стрижнів спершу ПРИСКОРИЛИ реакцію!",
    "L8": "Отже: погана конструкція плюс людські помилки — дорівнює… ось це все.",
    "L9": "[mischievously] Ну що… відмерзаємо?",
}

tl = open("timeline.js", encoding="utf-8").read()
TL = json.loads(tl[tl.index("{"):tl.rindex("}") + 1])
os.makedirs(OUT, exist_ok=True)

for l in TL["lines"]:
    text = SPOKEN.get(l["id"], l["text"].replace("*", ""))
    if not MODEL.startswith("eleven_v3"):
        text = re.sub(r"\[[^\]]*\]\s*", "", text)  # теги емоцій розуміє лише v3
    sig = hashlib.md5(f"{VOICE}|{MODEL}|{text}".encode()).hexdigest()
    jp = f"{OUT}/{l['id']}.json"
    if os.path.exists(jp) and json.load(open(jp)).get("sig") == sig:
        continue
    body = {"text": text, "model_id": MODEL, "language_code": "uk",
            "voice_settings": {"stability": 0.5 if MODEL.startswith("eleven_v3") else 0.4,
                               "similarity_boost": 0.8, "style": 0.35}}
    r = subprocess.run(["curl", "-s", "-X", "POST",
                        f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128",
                        "-H", f"xi-api-key: {KEY}", "-H", "Content-Type: application/json",
                        "-d", json.dumps(body)], capture_output=True)
    d = json.loads(r.stdout)
    if "audio_base64" not in d:
        sys.exit(f"{l['id']}: {str(d)[:400]}")
    open(f"{OUT}/{l['id']}.mp3", "wb").write(base64.b64decode(d["audio_base64"]))
    a = d["alignment"]
    json.dump({"sig": sig, "voice": VOICE, "model": MODEL, "text": text,
               "chars": a["characters"], "start": a["character_start_times_seconds"],
               "end": a["character_end_times_seconds"]}, open(jp, "w"), ensure_ascii=False)
    print(l["id"], f"{a['character_end_times_seconds'][-1]:.2f}s", text)
