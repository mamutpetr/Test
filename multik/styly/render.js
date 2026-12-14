// Рендер кадрів: node render.js            -> frames/f00000.png ... (30 fps)
//                node render.js 3 12.5 30   -> лише превʼю цих секунд у preview/
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = __dirname, FPS = 30, WORKERS = 4;
const MIME = { '.html': 'text/html', '.woff2': 'font/woff2', '.js': 'text/javascript', '.mjs': 'text/javascript' };

const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, r));
  const VERT = !!process.env.VERT;
  const url = `http://127.0.0.1:${server.address().port}/${process.env.PAGE || 'index.html?x=1'}&render=1`;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async () => {
    const p = await browser.newPage({ viewport: VERT ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 } });
    p.on('pageerror', e => console.error('PAGE ERROR', e.message));
    await p.goto(url); await p.waitForFunction(() => window.ready === true);
    return p;
  };
  const grab = (p, t) => p.evaluate(t => { renderAt(t); return document.getElementById('c').toDataURL('image/png'); }, t);
  const save = (file, data) => fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));

  const times = process.argv.slice(2).map(Number);
  if (times.length) {
    fs.mkdirSync(path.join(ROOT, 'preview'), { recursive: true });
    const p = await open();
    for (const t of times) save(path.join(ROOT, 'preview', `${process.env.TAG || 't'}${t}.png`), await grab(p, t));
  } else {
    const dir = path.join(ROOT, process.env.FRAMES || 'frames'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
    const p0 = await open(); const DUR = await p0.evaluate(() => window.DUR); await p0.close();
    const N = Math.round(DUR * FPS); let done = 0;
    await Promise.all(Array.from({ length: WORKERS }, async (_, k) => {
      const p = await open();
      for (let i = k; i < N; i += WORKERS) {
        save(path.join(dir, `f${String(i).padStart(5, '0')}.png`), await grab(p, i / FPS));
        if (++done % 100 === 0) console.log(`${done}/${N}`);
      }
    }));
  }
  await browser.close(); server.close();
})();
