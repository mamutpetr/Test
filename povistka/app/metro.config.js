// Learn more: https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);

// matrix-sdk-crypto-wasm locates its .wasm via `import.meta.url`, which Metro
// does not provide. On web we swap its entry for a shim that loads the same
// file from /matrix_sdk_crypto_wasm_bg.wasm (copied to public/ by
// scripts/copy-wasm.js). Native (Hermes) has no WebAssembly at all; there the
// core detects that and runs without E2EE (see ARCHITECTURE.md).
const shim = path.resolve(__dirname, "shims/matrix-sdk-crypto-wasm.js");
const upstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === "@matrix-org/matrix-sdk-crypto-wasm") {
    return { type: "sourceFile", filePath: shim };
  }
  return (upstream ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
