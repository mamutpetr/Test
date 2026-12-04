import "../lib/polyfills";
import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { ThemeProvider, useTheme } from "../lib/theme";
import { I18nProvider, useT } from "../lib/i18n";
import { SessionProvider, useSession } from "../lib/session";
import { Avatar } from "../ui/kit";

function Gate() {
  const { status } = useSession();
  const segments = useSegments();
  const router = useRouter();
  const { c, dark } = useTheme();
  useEffect(() => {
    const onLogin = segments[0] === "login";
    if (status === "signedOut" && !onLogin) router.replace("/login");
    if (status === "ready" && onLogin) router.replace("/");
  }, [status, segments, router]);
  return (
    <>
      <StatusBar style={dark ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }} />
      <NoticeBanner />
    </>
  );
}

/** In-app banner: "Олена · нове повідомлення". Never shows message text. */
function NoticeBanner() {
  const { notice, dismissNotice } = useSession();
  const { c } = useTheme();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(dismissNotice, 4000);
    return () => clearTimeout(id);
  }, [notice, dismissNotice]);
  if (!notice) return null;
  return (
    <Pressable
      testID="notice-banner"
      onPress={() => {
        dismissNotice();
        router.push({ pathname: "/chat/[id]", params: { id: notice.roomId } });
      }}
      style={{
        position: "absolute",
        top: insets.top + 8,
        left: 12,
        right: 12,
        backgroundColor: c.surface,
        borderColor: c.accent,
        borderWidth: 1,
        borderRadius: 14,
        padding: 12,
        flexDirection: "row",
        gap: 10,
        alignItems: "center",
        shadowColor: "#000",
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 6,
      }}
    >
      <Avatar name={notice.senderName} size={32} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.text, fontWeight: "600" }} numberOfLines={1}>
          {notice.senderName} · {t.newMessage}
        </Text>
        {notice.kind !== "direct" ? (
          <Text style={{ color: c.textMuted, fontSize: 12 }} numberOfLines={1}>
            {notice.roomName}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <I18nProvider>
        <ThemeProvider>
          <SessionProvider>
            <Gate />
          </SessionProvider>
        </ThemeProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}
