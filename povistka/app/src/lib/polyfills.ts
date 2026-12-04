// Runtime gaps of React Native (Hermes) that matrix-js-sdk relies on.
// No-ops on web, where browsers provide all of these.
import { Platform } from "react-native";
import { getRandomValues } from "expo-crypto";

if (Platform.OS !== "web") {
  // Full WHATWG URL / URLSearchParams (RN's built-in URL is partial).
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("react-native-url-polyfill/auto");
  const g = globalThis as { crypto?: { getRandomValues?: unknown } };
  if (!g.crypto) g.crypto = {};
  if (typeof g.crypto.getRandomValues !== "function") g.crypto.getRandomValues = getRandomValues;
}
