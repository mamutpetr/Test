import { useState } from "react";
import { FlatList, View } from "react-native";
import { useRouter } from "expo-router";
import { authed, useClient, useClientState } from "../../lib/session";
import { useT } from "../../lib/i18n";
import { Button, Empty, Header, Screen } from "../../ui/kit";
import { ChatRow } from "../../ui/ChatRow";

function Communities() {
  const client = useClient();
  const [showArchive, setShowArchive] = useState(false);
  const chats = useClientState((cl) => cl.chats({ archived: showArchive }).filter((ch) => ch.kind !== "direct"));
  const archivedCount = useClientState((cl) => cl.chats({ archived: true }).filter((ch) => ch.kind !== "direct").length);
  const router = useRouter();
  const { t } = useT();
  return (
    <Screen>
      <Header title={t.communities} />
      <View style={{ flexDirection: "row", gap: 10, padding: 12 }}>
        <Button title={t.newGroup} kind="secondary" onPress={() => router.push("/new-group")} style={{ flex: 1 }} testID="new-group" />
        <Button title={t.newChannel} kind="secondary" onPress={() => router.push("/new-channel")} style={{ flex: 1 }} testID="new-channel" />
      </View>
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
        ListEmptyComponent={<Empty text={t.noCommunities} />}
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

export default authed(Communities);
