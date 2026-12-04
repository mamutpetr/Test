import { Platform } from "react-native";

/**
 * Homeserver for the closed test. Set EXPO_PUBLIC_HOMESERVER_URL in .env.
 * Android emulator reaches the host machine as 10.0.2.2.
 */
export const DEFAULT_HOMESERVER =
  process.env.EXPO_PUBLIC_HOMESERVER_URL ?? (Platform.OS === "android" ? "http://10.0.2.2:8008" : "http://localhost:8008");
