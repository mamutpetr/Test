// Нарізка вертикальних шортів з master_vertical.mp4: node make_shorts.js
// segs — шматки таймлайну мультика (секунди), items — написи поверх (час — від початку шорта).
const http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = __dirname, OUT = path.join(ROOT, process.env.OUT || 'shorts'), TMP = path.join(ROOT, 'shorts_tmp');
const GREY = '#9b9b9b', RED = '#e0362c';

const head = (title, sub) => [
  { text: 'ЧОМУ ЦЕ СТАЛОСЯ?', y: 52, size: 36, pill: true },
  { text: title, y: 130, size: 72, maxw: 1000 },
  ...(sub ? [{ text: sub, y: 196, size: 40, c: GREY, w: 500 }] : []),
];
// таймінги беруться з timeline.js (згенеровано layout.py за голосом)
const TLsrc = fs.readFileSync(path.join(ROOT, 'timeline.js'), 'utf8');
const TL = JSON.parse(TLsrc.slice(TLsrc.indexOf('{'), TLsrc.lastIndexOf('}') + 1));
const S = TL.S, K = TL.K, L = Object.fromEntries(TL.lines.map(l => [l.id, l.t])), DUR = TL.duration;
const BOOM = [15.6, 18.0];
const SHORTS = [
  { name: '01_shcho_stalosia_o_0123_ch1', segs: [[0, S.TURB]],
    items: [...head('Що сталося о 01:23?', 'Чорнобиль · частина 1/3'),
      { text: 'ніч на 26 квітня 1986…', y: 1700, size: 60, c: GREY, w: 500, from: 0.5, to: 15.5 },
      { text: 'далі — частина 2 →', y: 380, size: 70, c: RED, from: S.TURB - 1.8 }] },
  { name: '02_navishcho_vytiahly_stryzhni_ch2', segs: [BOOM, [S.TURB, S.CHAN]],
    items: [...head('Навіщо витягли стрижні?', 'Чорнобиль · частина 2/3'),
      { text: 'далі — частина 3 →', y: 1880, size: 50, c: RED, from: 2.4 + S.CHAN - S.TURB - 1.8 }] },
  { name: '03_chomu_reaktor_vybukhnuv_ch3', segs: [BOOM, [S.CHAN, DUR]],
    items: [...head('Чому ж він вибухнув?', 'Чорнобиль · частина 3/3')] },
  { name: '04_chornobyl_ostannia_khvylyna', segs: [[1.2, 2.6], [3.6, 5.0], [5.4, 6.6], [7.8, 8.8], [9.4, 10.6], [11.0, 12.0], [12.6, 18.4], [19.2, S.TURB - 0.1]],
    items: [...head('Остання хвилина Чорнобиля', '01:23, 26 квітня 1986'),
      { text: 'пояснення — у частинах 1–3', y: 380, size: 54, c: RED, from: 15 }] },
  { name: '05_knopka_yaka_ne_vriatuvala', segs: [[9.0, 10.6], [12.2, 18.0], [S.ROD, K.FAST + 2.2]],
    items: [...head('Кнопка, яка не врятувала', 'АЗ-5 · Чорнобиль')] },
  { name: '06_pedal_gazu_rbmk', segs: [[15.6, 17.9], [S.CHAN, S.ROD], [L.L9 - 0.15, S.END]],
    items: [...head('Педаль газу, що тисне сама', 'головна вада реактора РБМК')] },
  { name: '07_211_stryzhniv_8', segs: [[15.6, 17.9], [S.CR2, S.CHAN]],
    items: [...head('211 стрижнів → 8', 'як «розігнали» реактор')] },
  { name: '08_shcho_vseredyni_reaktora', segs: [[13.8, 15.6], [S.CHAN, S.EXT2]],
    items: [...head('Що було всередині реактора?', 'Чорнобиль · 01:23')] },
  { name: '09_chornobyl_povnistiu', segs: [[0, DUR]],
    items: [...head('Чому вибухнув Чорнобиль?', 'повна версія')] },
];

const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : 'font/woff2' });
  fs.createReadStream(f).pipe(res);
});

(async () => {
  fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP); fs.mkdirSync(OUT, { recursive: true });
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html?render=1&vert=1`);
  await page.waitForFunction(() => window.ready === true);

  for (const sh of SHORTS) {
    const total = sh.segs.reduce((s, [a, b]) => s + b - a, 0);
    const pngs = [];
    for (const [i, it] of sh.items.entries()) {
      const data = await page.evaluate(items => window.renderOverlay(items), [it]);
      const f = path.join(TMP, `${sh.name}_${i}.png`); fs.writeFileSync(f, Buffer.from(data.split(',')[1], 'base64'));
      pngs.push({ f, from: it.from ?? 0, to: it.to ?? total + 1 });
    }
    const args = ['-v', 'error', '-y', '-i', path.join(ROOT, 'master_vertical.mp4'), ...pngs.flatMap(p => ['-loop', '1', '-framerate', '30', '-t', String(total), '-i', p.f])];
    let fc = '';
    sh.segs.forEach(([a, b], i) => {
      const d = (b - a).toFixed(3);
      fc += `[0:v]trim=start=${a}:end=${b},setpts=PTS-STARTPTS[v${i}];`;
      fc += `[0:a]atrim=start=${a}:end=${b},asetpts=PTS-STARTPTS,afade=t=in:d=0.04,afade=t=out:st=${(b - a - 0.06).toFixed(3)}:d=0.06[a${i}];`;
    });
    fc += sh.segs.map((_, i) => `[v${i}][a${i}]`).join('') + `concat=n=${sh.segs.length}:v=1:a=1[vc][ac];`;
    let last = 'vc';
    pngs.forEach((p, i) => {
      const fadeIn = `[${i + 1}:v]format=rgba,fade=t=in:st=${p.from}:d=0.25:alpha=1[o${i}];`;
      fc += fadeIn + `[${last}][o${i}]overlay=0:0:enable='between(t,${p.from},${p.to})'[x${i}];`;
      last = `x${i}`;
    });
    fc += `[${last}]fade=t=out:st=${(total - 0.4).toFixed(3)}:d=0.4:color=white[vout];[ac]afade=t=out:st=${(total - 0.4).toFixed(3)}:d=0.4[aout]`;
    const out = path.join(OUT, `${sh.name}.mp4`);
    execFileSync('ffmpeg', [...args, '-filter_complex', fc, '-map', '[vout]', '-map', '[aout]',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', '30',
      '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out]);
    console.log(`${sh.name}.mp4  ${total.toFixed(1)} c`);
  }
  await browser.close(); server.close();
  fs.rmSync(TMP, { recursive: true, force: true });
})();
