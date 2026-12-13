# «Чому вибухнув Чорнобиль?» — мультик, зібраний кодом

**v5 (`chornobyl_v5_3d.mp4`, ~75 с):** 3D-простір: перспективна камера літає крізь локації
(`engine3d.js` — рушій, `world3d.js` — локації і монтажний лист). Лінії лишаються «від руки».

**v4 (`v4.html`):** справжній український голос (ElevenLabs), 28 шотів,
камера рухається ~95% часу (стоїть лише в навмисних паузах), кран-удари на ключових словах.

- `index.html` — анімація (canvas), монтажний лист `SHOTS`. Відкрий у браузері, щоб дивитися наживо.
- `tts.py` — озвучка реплік через ElevenLabs (eleven_v3, голос Charlie) -> `voice/*.mp3` + таймінги букв.
  Ключ API підставляє проксі середовища (заголовок `xi-api-key`); у скрипті лише заглушка.
- `layout.py` — розкладка за голосом: пише `timeline.js` (сцени, репліки, ключові слова) і `talk.js` (губи, друк тексту).
  Текст бульбашок і порядок реплік — тут; що саме вимовляти — `SPOKEN` у `tts.py`.
- `audio.py` — шуми, музика і голос, пише `sound.wav`.
- `render.js` — рендер кадрів через headless Chromium (30 fps).
- Архів: `v1.html`/`chornobyl.mp4`, `v2.html`/`chornobyl_v2.mp4`, `chornobyl_v3.mp4`.

Збірка:
```
npm install
python3 tts.py        # голос (кешується, повторно не генерує)
python3 layout.py     # таймлайн під голос
python3 audio.py
node render.js
ffmpeg -framerate 30 -i frames/f%05d.png -i sound.wav -c:v libx264 -crf 16 -pix_fmt yuv420p -tune animation -c:a aac -b:a 192k -shortest chornobyl_v5_3d.mp4
```

## Вертикальні шорти (1080×1920)
```
VERT=1 FRAMES=frames_v node render.js
ffmpeg -framerate 30 -i frames_v/f%05d.png -i sound.wav -c:v libx264 -crf 15 -pix_fmt yuv420p -tune animation -c:a aac -b:a 192k -shortest master_vertical.mp4
OUT=shorts_v5 node make_shorts.js      # -> shorts_v5/*.mp4 (список і заголовки — у make_shorts.js)
```
