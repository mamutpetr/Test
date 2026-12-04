import { useState } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { authed, useClient } from "../lib/session";
import { useTheme } from "../lib/theme";
import { useT } from "../lib/i18n";
import { Button, Field, Header, Screen } from "../ui/kit";

function NewChannel() {
  const client = useClient();
  const router = useRouter();
  const { c } = useTheme();
  const { t } = useT();
  const [name, setName] = useState("");
  const [topic, setTopic] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <Screen>
      <Header title={t.newChannel} back />
      <View style={{ padding: 16, gap: 14 }}>
        <Field label={t.channelName} value={name} onChangeText={setName} testID="channel-name" />
        <Field label={t.channelTopic} value={topic} onChangeText={setTopic} />
        <Text style={{ color: c.textMuted }}>
          {t.publicChannelNote} {t.onlyAdminsPost}.
        </Text>
        {err ? <Text style={{ color: c.danger }}>{err}</Text> : null}
        <Button
          testID="channel-create"
          title={t.create}
          busy={busy}
          disabled={!name.trim()}
          onPress={async () => {
            setBusy(true);
            try {
              const id = await client.createChannel(name.trim(), topic.trim() || undefined);
              router.replace({ pathname: "/chat/[id]", params: { id } });
            } catch (e) {
              setErr((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        />
      </View>
    </Screen>
  );
}

export default authed(NewChannel);
