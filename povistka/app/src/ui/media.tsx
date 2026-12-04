import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Platform, Pressable, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import type { ImageInfo } from "@povistka/core";
import { useClient } from "../lib/session";
import { useTheme } from "../lib/theme";

function bytesToBase64(bytes: Uint8Array): string {
  let s = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) s += String.fromCharCode(...bytes.subarray(i, i + chunk));
  return btoa(s);
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Downloads (and decrypts on device, for E2EE rooms) then shows an image. */
export function ChatImage({ image, maxWidth = 240 }: { image: ImageInfo; maxWidth?: number }) {
  const client = useClient();
  const { c } = useTheme();
  const [uri, setUri] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let revoke: string | null = null;
    let alive = true;
    client
      .downloadImage(image)
      .then((bytes) => {
        if (!alive) return;
        const type = image.mimetype ?? "image/jpeg";
        if (Platform.OS === "web") {
          revoke = URL.createObjectURL(new Blob([bytes as BlobPart], { type }));
          setUri(revoke);
        } else {
          setUri(`data:${type};base64,${bytesToBase64(bytes)}`);
        }
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      if (revoke) URL.revokeObjectURL(revoke);
    };
  }, [client, image]);
  const ratio = image.w && image.h ? image.h / image.w : 0.75;
  const w = Math.min(maxWidth, Math.max(120, image.w ?? maxWidth));
  const h = Math.min(320, Math.max(60, w * ratio));
  if (failed) return <Text style={{ color: c.textMuted }}>📷 {image.name}</Text>;
  if (!uri)
    return (
      <View style={{ width: w, height: h, alignItems: "center", justifyContent: "center", backgroundColor: c.surfaceAlt, borderRadius: 10 }}>
        <ActivityIndicator color={c.accent} />
      </View>
    );
  return (
    <Pressable>
      <Image testID="chat-image" source={{ uri }} style={{ width: w, height: h, borderRadius: 10 }} resizeMode="cover" accessibilityLabel={image.name} />
    </Pressable>
  );
}

export interface PickedImage {
  bytes: Uint8Array;
  mimetype: string;
  name: string;
  w?: number;
  h?: number;
}

export async function pickImage(): Promise<PickedImage | null> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.85, base64: Platform.OS !== "web" });
  if (res.canceled || !res.assets[0]) return null;
  const a = res.assets[0];
  let bytes: Uint8Array;
  if (a.base64) bytes = base64ToBytes(a.base64);
  else bytes = new Uint8Array(await (await fetch(a.uri)).arrayBuffer());
  const mimetype = a.mimeType ?? "image/jpeg";
  return { bytes, mimetype, name: a.fileName ?? `photo.${mimetype.split("/")[1] ?? "jpg"}`, w: a.width, h: a.height };
}
