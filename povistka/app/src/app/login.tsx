import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { useSession } from "../lib/session";
import { useTheme } from "../lib/theme";
import { useT } from "../lib/i18n";
import { DEFAULT_HOMESERVER } from "../lib/config";
import { Button, Field, Screen, Wordmark } from "../ui/kit";

export default function Login() {
  const { signIn, status } = useSession();
  const { c } = useTheme();
  const { t, lang, setLang } = useT();
  const [server, setServer] = useState(DEFAULT_HOMESERVER);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setErr(null);
    try {
      await signIn(server.trim(), username.trim(), password);
    } catch (e) {
      setErr(`${t.loginFailed}\n${(e as Error).message ?? ""}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 16, maxWidth: 460, width: "100%", alignSelf: "center", flexGrow: 1, justifyContent: "center" }}>
          <View style={{ marginBottom: 12 }}>
            <Wordmark size={40} />
            <Text style={{ color: c.textMuted, marginTop: 6 }}>{t.tagline}</Text>
          </View>
          <Field label={t.username} placeholder={t.usernameHint} autoCapitalize="none" autoCorrect={false} value={username} onChangeText={setUsername} testID="login-username" />
          <Field label={t.password} secureTextEntry value={password} onChangeText={setPassword} onSubmitEditing={submit} testID="login-password" />
          <Field label={t.server} autoCapitalize="none" autoCorrect={false} value={server} onChangeText={setServer} testID="login-server" />
          {err ? <Text style={{ color: c.danger }}>{err}</Text> : null}
          <Button title={busy || status === "starting" ? t.loggingIn : t.login} onPress={submit} busy={busy} disabled={!username || !password} testID="login-submit" />
          <Text style={{ color: c.textMuted, fontSize: 13 }}>{t.closedTest}</Text>
          <Button title={lang === "uk" ? "English" : "Українська"} kind="ghost" onPress={() => setLang(lang === "uk" ? "en" : "uk")} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
