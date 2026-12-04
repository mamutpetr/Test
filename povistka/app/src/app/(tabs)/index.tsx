import { useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { authed, useClient, useClientState } from "../../lib/session";
import { useTheme } from "../../lib/theme";
import { useT } from "../../lib/i18n";
import { Button, Empty, Screen, Wordmark } from "../../ui/kit";
import { ChatRow } from "../../ui/ChatRow";
import { Icon } from "../../ui/icons";

function Inbox() {
  const client = useClient();
  const [showArchive, setShowArchive] = useState(false);
  const chats = useClientState((cl) => cl.chats({ archived: showArchive }).filter((ch) => ch.kind === "direct"));
  const archivedCount = useClientState((cl) => cl.chats({ archived: true }).filter((ch) => ch.kind === "direct").length);
  const offline = useClientState((cl) => cl.connection === "offline");
  const router = useRouter();
  const { c } = useTheme();
  const { t } = useT();
  return (
    <Screen>
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 10 }}>
        <View style={{ flex: 1 }}>
          <Wordmark size={26} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t.profile} testID="open-profile" onPress={() => router.push("/profile")} hitSlop={10}>
          <Icon name="person" color={c.text} />
        </Pressable>
      </View>
      {offline ? <Text style={{ backgroundColor: c.accentSoft, color: c.text, padding: 10, fontSize: 13 }}>{t.offline}</Text> : null}
      {!client.e2ee ? <Text style={{ backgroundColor: c.surfaceAlt, color: c.textMuted, padding: 10, fontSize: 13 }}>{t.e2eeUnavailable}</Text> : null}
      <FlatList
        data={chats}
        keyExtractor={(x) => x.id}
        ListHeaderComponent={
          archivedCount > 0 || showArchive ? (
            <Button
              testID="toggle-archive-view"
              title={showArchive ? `← ${t.back}` : `${t.archiveTitle} · ${archivedCount}`}
              kind="ghost"
              onPress={() => setShowArchive(!showArchive)}
              style={{ alignSelf: "flex-start" }}
            />
          ) : undefined
        }
        ListEmptyComponent={<Empty text={t.noChats} />}
        renderItem={({ item }) => (
          <ChatRow
            chat={item}
            onPress={() => router.push({ pathname: "/chat/[id]", params: { id: item.id } })}
            onAccept={() => void client.join(item.id)}
            onDecline={() => void client.leave(item.id)}
          />
        )}
      />
    </Screen>
  );
}

export default authed(Inbox);
