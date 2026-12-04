import { useCallback, useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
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
