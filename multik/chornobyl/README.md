# «Чому вибухнув Чорнобиль?» — мультик, зібраний кодом

**v2 (`chornobyl_v2.mp4`, 60 с):** холодне відкриття без слів → вибух → час завмирає →
дядько-оповідач вилазить з люка й, бігаючи навколо застиглого вибуху, все пояснює → «відмерзаємо».

- `index.html` — анімація v2 (canvas). Відкрий у браузері, щоб дивитися наживо.
- `timeline.js` — репліки дядька і їхній час (редагуй текст тут).
- `audio.py` — синтез звуку + голос-«белькотіння», пише `sound.wav` і `talk.js` (таймінги губ).
- `render.js` — рендер кадрів через headless Chromium (30 fps, 1920×1080).
- `v1.html`, `audio_v1.py`, `chornobyl.mp4` — перша версія.

Збірка:
```
npm install
python3 audio.py
node render.js
ffmpeg -framerate 30 -i frames/f%05d.png -i sound.wav -c:v libx264 -crf 16 -pix_fmt yuv420p -tune animation -c:a aac -b:a 192k -shortest chornobyl_v2.mp4
```
