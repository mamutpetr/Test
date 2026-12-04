import { FlatList, View } from "react-native";
import { useRouter } from "expo-router";
import { authed, useClient, useClientState } from "../../lib/session";
import { useT } from "../../lib/i18n";
import { Button, Empty, Header, Screen } from "../../ui/kit";
import { ChatRow } from "../../ui/ChatRow";

function Communities() {
  const client = useClient();
  const chats = useClientState((cl) => cl.chats().filter((ch) => ch.kind !== "direct"));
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
