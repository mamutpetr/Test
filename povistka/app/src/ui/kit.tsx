import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useTheme } from "../lib/theme";
import { useT } from "../lib/i18n";
import { Icon } from "./icons";

export function Screen({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }, style]}>{children}</View>
  );
}

export function Header({
  title,
  subtitle,
  back,
  right,
  onTitlePress,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  right?: ReactNode;
  onTitlePress?: () => void;
}) {
  const { c } = useTheme();
  const { t } = useT();
  const router = useRouter();
  return (
    <View style={[styles.header, { borderBottomColor: c.border, backgroundColor: c.bg }]}>
      {back ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.back}
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
          style={styles.headerBtn}
          hitSlop={10}
        >
          <Icon name="back" color={c.text} />
        </Pressable>
      ) : null}
      <Pressable style={{ flex: 1 }} onPress={onTitlePress} disabled={!onTitlePress} accessibilityRole={onTitlePress ? "button" : undefined}>
        <Text numberOfLines={1} style={[styles.headerTitle, { color: c.text }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} style={{ color: c.textMuted, fontSize: 13 }}>
            {subtitle}
          </Text>
        ) : null}
      </Pressable>
      {right}
    </View>
  );
}

export function Button({
  title,
  onPress,
  kind = "primary",
  disabled,
  busy,
  style,
  testID,
}: {
  title: string;
  onPress: () => void;
  kind?: "primary" | "secondary" | "danger" | "ghost";
  disabled?: boolean;
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const { c } = useTheme();
  const bg = kind === "primary" ? c.accent : kind === "secondary" ? c.surfaceAlt : "transparent";
  const fg = kind === "primary" ? c.onAccent : kind === "danger" ? c.danger : kind === "ghost" ? c.accent : c.text;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || busy}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        kind === "danger" && { borderWidth: 1, borderColor: c.danger },
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : <Text style={{ color: fg, fontWeight: "600", fontSize: 15 }}>{title}</Text>}
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label?: string }) {
  const { c } = useTheme();
  const { label, style, ...rest } = props;
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={{ color: c.textMuted, fontSize: 13 }}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={c.textMuted}
        {...rest}
        style={[styles.input, { backgroundColor: c.surface, color: c.text, borderColor: c.border }, style as TextStyle]}
      />
    </View>
  );
}

const avatarTones = ["#B86E00", "#5B6B4E", "#7A4E3A", "#3F5E6B", "#6B4F6B", "#8A6A2F"];

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const clean = name.replace(/^[@#!]/, "").trim();
  const letter = (clean[0] ?? "?").toUpperCase();
  let h = 0;
  for (const ch of clean) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        backgroundColor: avatarTones[h % avatarTones.length],
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ color: "#FFF8EC", fontWeight: "700", fontSize: size * 0.42 }}>{letter}</Text>
    </View>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  const { c } = useTheme();
  return (
    <Text style={{ color: c.textMuted, fontSize: 12, fontWeight: "700", letterSpacing: 0.8, textTransform: "uppercase", marginTop: 18, marginBottom: 8 }}>
      {children}
    </Text>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return <View style={[{ backgroundColor: c.surface, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.border }, style]}>{children}</View>;
}

export function Pill({ text, tone = "muted" }: { text: string; tone?: "muted" | "accent" }) {
  const { c } = useTheme();
  return (
    <View style={{ backgroundColor: tone === "accent" ? c.accentSoft : c.surfaceAlt, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Text style={{ color: tone === "accent" ? c.accent : c.textMuted, fontSize: 11, fontWeight: "700" }}>{text}</Text>
    </View>
  );
}

export function Empty({ text }: { text: string }) {
  const { c } = useTheme();
  return <Text style={{ color: c.textMuted, textAlign: "center", padding: 32, lineHeight: 21 }}>{text}</Text>;
}

export function Wordmark({ size = 34 }: { size?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end" }}>
      <Text style={{ color: c.text, fontSize: size, fontWeight: "800", letterSpacing: -1 }}>повістка</Text>
      <View style={{ width: size * 0.26, height: size * 0.26, borderRadius: size, backgroundColor: c.accent, marginLeft: 3, marginBottom: size * 0.16 }} />
    </View>
  );
}

export function formatTime(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  if (sameDay) return `${hh}:${mm}`;
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`;
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: 56,
  },
  headerBtn: { padding: 4 },
  headerTitle: { fontSize: 19, fontWeight: "700" },
  button: { paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12, alignItems: "center", justifyContent: "center", minHeight: 46 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 16 },
});
