import { useCallback, useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import type { DeviceInfo } from "@povistka/core";
import { authed, useClient, useSession } from "../lib/session";
import { useTheme, type ThemeMode } from "../lib/theme";
import { useT } from "../lib/i18n";
import { Avatar, Button, Card, Field, formatTime, Header, Screen, SectionTitle } from "../ui/kit";

function Profile() {
  const client = useClient();
  const { signOut } = useSession();
  const { c, mode, setMode } = useTheme();
  const { t, lang, setLang } = useT();
  const [name, setName] = useState("");
  const [savedName, setSavedName] = useState("");
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const reload = useCallback(() => {
    void client.devices().then(setDevices).catch(() => undefined);
  }, [client]);

  useEffect(() => {
    void client.displayName().then((n) => {
      setName(n);
      setSavedName(n);
    });
    reload();
  }, [client, reload]);

  const themes: [ThemeMode, string][] = [
    ["system", t.themeSystem],
    ["light", t.themeLight],
    ["dark", t.themeDark],
  ];

  return (
    <Screen>
      <Header title={t.profile} back />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
          <Avatar name={savedName || client.userId} size={64} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontSize: 20, fontWeight: "700" }}>{savedName}</Text>
            <Text testID="my-nick" selectable style={{ color: c.textMuted }}>
              {t.yourNick}: {client.userId.split(":")[0]}
            </Text>
          </View>
        </View>

        <SectionTitle>{t.displayName}</SectionTitle>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          <View style={{ flex: 1 }}>
            <Field value={name} onChangeText={setName} />
          </View>
          <Button
            title={t.save}
            disabled={!name.trim() || name === savedName}
            onPress={() => void client.setDisplayName(name.trim()).then(() => setSavedName(name.trim()))}
          />
        </View>

        <SectionTitle>{t.appearance}</SectionTitle>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {themes.map(([m, label]) => (
            <Button key={m} title={label} kind={mode === m ? "primary" : "secondary"} onPress={() => setMode(m)} style={{ flex: 1 }} />
          ))}
        </View>

        <SectionTitle>{t.language}</SectionTitle>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Button title="Українська" kind={lang === "uk" ? "primary" : "secondary"} onPress={() => setLang("uk")} style={{ flex: 1 }} />
          <Button title="English" kind={lang === "en" ? "primary" : "secondary"} onPress={() => setLang("en")} style={{ flex: 1 }} />
        </View>

        <SectionTitle>{t.e2ee}</SectionTitle>
        <Text style={{ color: c.textMuted }}>{client.e2ee ? `🔒 ${t.e2eeOn}` : t.e2eeUnavailable}</Text>

        {client.e2ee ? <Recovery /> : null}

        <SectionTitle>{t.devices}</SectionTitle>
        {msg ? <Text style={{ color: c.danger, marginBottom: 8 }}>{msg}</Text> : null}
        {devices.map((d) => (
          <Card key={d.deviceId} style={{ marginBottom: 8, gap: 8 }}>
            <Text style={{ color: c.text, fontWeight: "600" }}>
              {d.displayName ?? d.deviceId} {d.current ? `· ${t.thisDevice}` : ""}
            </Text>
            <Text style={{ color: c.textMuted, fontSize: 12 }}>
              {d.deviceId}
              {d.lastSeenTs ? ` · ${formatTime(d.lastSeenTs)}` : ""}
            </Text>
            {!d.current ? (
              revoking === d.deviceId ? (
                <View style={{ gap: 8 }}>
                  <Field label={t.revokePassword} secureTextEntry value={password} onChangeText={setPassword} />
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <Button
                      title={t.revoke}
                      kind="danger"
                      disabled={!password}
                      onPress={() =>
                        void client
                          .revokeDevice(d.deviceId, password)
                          .then(() => {
                            setRevoking(null);
                            setPassword("");
                            setMsg(null);
                            reload();
                          })
                          .catch((e: Error) => setMsg(`${t.error}: ${e.message}`))
                      }
                      style={{ flex: 1 }}
                    />
                    <Button title={t.cancel} kind="secondary" onPress={() => setRevoking(null)} style={{ flex: 1 }} />
                  </View>
                </View>
              ) : (
                <Button title={t.revoke} kind="secondary" onPress={() => setRevoking(d.deviceId)} />
              )
            ) : null}
          </Card>
        ))}

        <View style={{ height: 24 }} />
        <Button testID="logout" title={t.logout} kind="danger" onPress={() => void signOut()} />
      </ScrollView>
    </Screen>
  );
}

export default authed(Profile);

function Recovery() {
  const client = useClient();
  const { c } = useTheme();
  const { t } = useT();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [key, setKey] = useState<string | null>(null);
  const [entered, setEntered] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    void client.recoveryEnabled().then(setEnabled).catch(() => setEnabled(false));
  }, [client]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg(`${t.error}: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SectionTitle>{t.recovery}</SectionTitle>
      <Card style={{ gap: 10 }}>
        <Text style={{ color: c.textMuted }}>{enabled ? t.recoveryOn : t.recoveryOff}</Text>
        {key ? (
          <>
            <Text style={{ color: c.text }}>{t.recoveryShow}</Text>
            <Text testID="recovery-key" selectable style={{ color: c.text, fontFamily: "monospace", backgroundColor: c.surfaceAlt, padding: 10, borderRadius: 8 }}>
              {key}
            </Text>
            <Button title={t.copy} kind="secondary" onPress={() => void Clipboard.setStringAsync(key).then(() => setMsg(t.copied))} />
          </>
        ) : creating || enabled === false ? (
          <>
            <Field label={t.revokePassword} secureTextEntry value={password} onChangeText={setPassword} testID="recovery-password" />
            <Button
              testID="recovery-create"
              title={t.recoveryCreate}
              busy={busy}
              disabled={!password}
              onPress={() =>
                void run(async () => {
                  setKey(await client.setupRecovery(password));
                  setPassword("");
                  setEnabled(true);
                  setCreating(false);
                })
              }
            />
          </>
        ) : enabled ? (
          <>
            <Field label={t.recoveryEnter} value={entered} onChangeText={setEntered} autoCapitalize="none" autoCorrect={false} testID="recovery-input" />
            <Button
              testID="recovery-restore"
              title={t.recoveryRestore}
              busy={busy}
              disabled={!entered.trim()}
              onPress={() => void run(async () => setMsg(t.recoveryRestored(await client.restoreWithRecoveryKey(entered))))}
            />
            <Button title={t.recoveryReset} kind="ghost" onPress={() => setCreating(true)} />
          </>
        ) : null}
        {msg ? <Text style={{ color: c.textMuted }}>{msg}</Text> : null}
      </Card>
    </>
  );
}
