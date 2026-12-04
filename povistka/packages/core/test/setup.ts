// Node has WebAssembly; IndexedDB comes from fake-indexeddb so the Rust crypto
// store behaves like in a browser (and survives a client restart in-process).
import "fake-indexeddb/auto";
