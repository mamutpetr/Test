import { useState } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { authed, useClient } from "../lib/session";
import { useTheme } from "../lib/theme";
import { useT } from "../lib/i18n";
import { Button, Field, Header, Screen } from "../ui/kit";

function NewGroup() {
  const client = useClient();
  const router = useRouter();
  const { c } = useTheme();
  const { t } = useT();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <Screen>
      <Header title={t.newGroup} back />
      <View style={{ padding: 16, gap: 14 }}>
        <Field label={t.groupName} value={name} onChangeText={setName} testID="group-name" />
        <Text style={{ color: c.textMuted }}>{client.e2ee ? t.e2eeOn : t.e2eeUnavailable}</Text>
        {err ? <Text style={{ color: c.danger }}>{err}</Text> : null}
        <Button
          testID="group-create"
          title={t.create}
          busy={busy}
          disabled={!name.trim() || !client.e2ee}
          onPress={async () => {
            setBusy(true);
            try {
              const id = await client.createGroup(name.trim());
              router.replace({ pathname: "/info/[id]", params: { id } });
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

export default authed(NewGroup);
