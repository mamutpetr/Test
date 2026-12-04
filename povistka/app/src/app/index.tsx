import { Redirect } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import { useSession } from "../lib/session";
import { useTheme } from "../lib/theme";
import { useT } from "../lib/i18n";
import { Button, Wordmark } from "../ui/kit";

export default function Index() {
  const { status, error, signOut } = useSession();
  const { c } = useTheme();
  const { t } = useT();
  if (status === "ready") return <Redirect href="/(tabs)" />;
  if (status === "signedOut") return <Redirect href="/login" />;
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: c.bg, gap: 18, padding: 24 }}>
      <Wordmark />
      {status === "error" ? (
        <>
          <Text style={{ color: c.danger, textAlign: "center" }}>
            {t.error}: {error}
          </Text>
          <Button title={t.logout} kind="secondary" onPress={() => void signOut()} />
        </>
      ) : (
        <ActivityIndicator color={c.accent} />
      )}
    </View>
  );
}
