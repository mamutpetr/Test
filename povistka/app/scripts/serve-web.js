// Serves the exported web build (dist/) with SPA fallback. Usage: node scripts/serve-web.js [port]
const http = require("http");
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "../dist");
const port = Number(process.argv[2] ?? process.env.PORT ?? 8090);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".wasm": "application/wasm", ".png": "image/png", ".ico": "image/x-icon", ".json": "application/json", ".ttf": "font/ttf", ".css": "text/css" };
http
  .createServer((req, res) => {
    const url = decodeURIComponent((req.url ?? "/").split("?")[0]);
    let file = path.normalize(path.join(root, url));
    if (!file.startsWith(root)) return res.writeHead(403).end();
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, "index.html");
    res.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  })
  .listen(port, "127.0.0.1", () => console.log(`Повістка web: http://localhost:${port}`));
