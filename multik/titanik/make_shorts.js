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
const HIT = [14.2, S.FREEZE];
const T = 'Титанік';
const SHORTS = [
  { name: '01_ostanni_khvylyny_tytanika', segs: [[0, S.FLY]],
    items: [...head('Останні хвилини «Титаніка»', '14 квітня 1912, 23:40'),
      { text: 'пояснення — в інших частинах', y: 380, size: 54, c: RED, from: 19 }] },
  { name: '02_chetverta_truba_feik', segs: [HIT, [S.FLY, S.CUT]],
    items: [...head('Четверта труба — фейк', T)] },
  { name: '03_chomu_nepotoplyuvanyi_potonuv', segs: [HIT, [S.CUT, S.BOATS], [S.UNDER, S.DRAW]],
    items: [...head('Чому «непотоплюваний» потонув', 'лоток для льоду і 5 > 4')] },
  { name: '04_shlyupok_ne_vystachalo', segs: [HIT, [S.BOATS, S.RADIO], [S.LAUNCH, S.CALIF]],
    items: [...head('1178 місць на 2200 людей', 'шлюпки «Титаніка»')] },
  { name: '05_zatknys_ya_zainyatyi', segs: [[S.RADIO, S.SEA], [8.7, 12.0]],
    items: [...head('«Заткнись, я зайнятий»', '6 попереджень про лід')] },
  { name: '06_bez_binokliv', segs: [[S.SEA, S.UNDER]],
    items: [...head('Ні бінокля, ні місяця', '37 секунд до удару')] },
  { name: '07_plan_perevykonano', segs: [HIT, [S.DRAW, S.LAUNCH], [S.CALIF, S.CARP]],
    items: [...head('Ракети прийняли за свято', T)] },
  { name: '08_kin_uzhe_potonuv', segs: [[S.CARP, S.END + 1.5]],
    items: [...head('Двері замкнули, коли кінь потонув', 'що змінилося після «Титаніка»', )] },
  { name: '09_tytanik_povnistiu', segs: [[0, DUR]],
    items: [...head('Чому затонув «Титанік»?', 'повна версія')] },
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
