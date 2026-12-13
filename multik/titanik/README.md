# «Чому затонув «Титанік»?» — мультик кодом (~2:43)

Подача: спокійний беземоційний диктор (ElevenLabs, голос Brian, `eleven_v3`, stability 1.0), а картинка — навпаки:
3D-камера постійно літає, купа написів, штампів, конфеті й телеграм. Контраст — це і є жарт.

## Збірка
```
python3 tts.py            # голос -> voice/L*.mp3 + .json (потрібен ключ ElevenLabs через проксі)
python3 layout.py         # таймінги за голосом -> timeline.js, talk.js
python3 audio.py          # шуми + музика + голос -> sound.wav
node render.js            # кадри 1920x1080 -> frames/
ffmpeg -framerate 30 -i frames/f%05d.png -i sound.wav -c:v libx264 -crf 16 -pix_fmt yuv420p -tune animation -c:a aac -b:a 192k -shortest titanik.mp4
VERT=1 FRAMES=frames_v node render.js   # вертикальний мастер -> master_vertical.mp4
OUT=shorts node make_shorts.js          # 9 шортів
```
Превʼю окремих секунд: `node render.js 5 20.5 99` -> `preview/`.

## Файли
- `script.md` — сценарій, репліки, факти з джерелами.
- `index.html` — ядро: скетч-лінії, персонажі, бульбашки, картки, камера, «стоп-час».
- `engine3d.js` — 3D-рушій (камера, полігони, циліндри, спрайти, туман).
- `titanic3d.js` — світ (океан, корабель, айсберг, місток, радіорубка, розріз відсіків, лоток для льоду,
  підводна сцена, креслення, шлюпки, «Каліфорніан», розлам, «Карпатія», кінь) і монтажний лист `SHOTS`.
- `make_shorts.js` — нарізка шортів 15–40 с.
