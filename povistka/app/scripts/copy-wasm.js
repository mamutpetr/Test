// Copies the Rust crypto WASM next to the web bundle (see metro.config.js).
const fs = require("fs");
const path = require("path");
const rel = "@matrix-org/matrix-sdk-crypto-wasm/pkg/matrix_sdk_crypto_wasm_bg.wasm";
const candidates = [path.join(__dirname, "../node_modules", rel), path.join(__dirname, "../../node_modules", rel)];
const src = candidates.find((p) => fs.existsSync(p));
if (!src) throw new Error("matrix-sdk-crypto-wasm not installed; run npm install at the repo root");
const dst = path.join(__dirname, "../public/matrix_sdk_crypto_wasm_bg.wasm");
fs.mkdirSync(path.dirname(dst), { recursive: true });
fs.copyFileSync(src, dst);
console.log("copied crypto wasm ->", path.relative(process.cwd(), dst));
