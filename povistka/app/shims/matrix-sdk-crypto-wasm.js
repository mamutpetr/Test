// Metro-friendly entry for @matrix-org/matrix-sdk-crypto-wasm (see metro.config.js).
// Same logic as the package's index.mjs, without import.meta.
import * as bindings from "../../node_modules/@matrix-org/matrix-sdk-crypto-wasm/pkg/matrix_sdk_crypto_wasm_bg.js";

const WASM_URL = "/matrix_sdk_crypto_wasm_bg.wasm";

bindings.__wbg_set_wasm(
  new Proxy(
    {},
    {
      get() {
        throw new Error("matrix-sdk-crypto-wasm used before initAsync()");
      },
    },
  ),
);

let modPromise = null;

async function loadModuleAsync(url) {
  if (typeof WebAssembly !== "object") throw new Error("WebAssembly is not available on this runtime");
  const res = await fetch(url);
  const bytes = await res.arrayBuffer();
  const { instance } = await WebAssembly.instantiate(bytes, {
    "./matrix_sdk_crypto_wasm_bg.js": bindings,
  });
  bindings.__wbg_set_wasm(instance.exports);
  instance.exports.__wbindgen_start();
}

export async function initAsync(url = WASM_URL) {
  if (!modPromise) modPromise = loadModuleAsync(url);
  await modPromise;
}

export * from "../../node_modules/@matrix-org/matrix-sdk-crypto-wasm/pkg/matrix_sdk_crypto_wasm_bg.js";
