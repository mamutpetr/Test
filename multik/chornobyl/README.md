# «Чому вибухнув Чорнобиль?» — мультик, зібраний кодом

- `index.html` — уся анімація (canvas). Відкрий у браузері, щоб дивитися наживо.
- `render.js` — рендер кадрів через headless Chromium (30 fps, 1920×1080).
- `audio.py` — синтез звуку (numpy, без семплів).

Збірка:
```
npm install
python3 audio.py
node render.js
ffmpeg -framerate 30 -i frames/f%05d.png -i sound.wav -c:v libx264 -crf 16 -pix_fmt yuv420p -tune animation -c:a aac -b:a 192k -shortest chornobyl.mp4
```
