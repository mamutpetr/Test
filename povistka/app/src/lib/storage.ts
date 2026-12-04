import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

/**
 * Small key-value store. Native: Keystore/Keychain via expo-secure-store
 * (access tokens never land in plain files). Web: localStorage.
 */
export const kv = {
  async get(key: string): Promise<string | null> {
    if (Platform.OS === "web") return globalThis.localStorage?.getItem(`povistka.${key}`) ?? null;
    return SecureStore.getItemAsync(`povistka.${key}`);
  },
  async set(key: string, value: string): Promise<void> {
    if (Platform.OS === "web") {
      globalThis.localStorage?.setItem(`povistka.${key}`, value);
      return;
    }
    await SecureStore.setItemAsync(`povistka.${key}`, value);
  },
  async del(key: string): Promise<void> {
    if (Platform.OS === "web") {
      globalThis.localStorage?.removeItem(`povistka.${key}`);
      return;
    }
    await SecureStore.deleteItemAsync(`povistka.${key}`);
  },
};
