import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { parseInviteLink, type PublicRoomHit, type UserHit } from "@povistka/core";
import { authed, useClient, useClientState } from "../../lib/session";
import { useTheme } from "../../lib/theme";
import { useT } from "../../lib/i18n";
import { Avatar, Button, Card, Empty, Field, Header, Screen, SectionTitle } from "../../ui/kit";

function Search() {
  const client = useClient();
  const router = useRouter();
  const { c } = useTheme();
  const { t } = useT();
  const [q, setQ] = useState("");
  const [people, setPeople] = useState<UserHit[]>([]);
  const [rooms, setRooms] = useState<PublicRoomHit[]>([]);
  const local = useClientState((cl) => (link ? [] : cl.searchMessages(q)));
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const link = parseInviteLink(q);

  useEffect(() => {
    setMsg(null);
    if (!q.trim() || link) {
      setPeople([]);
      setRooms([]);
      return;
    }
    let alive = true;
    const id = setTimeout(async () => {
      const [p, r] = await Promise.all([
        client.searchUsers(q).catch(() => []),
        q.trim().startsWith("@") ? Promise.resolve([]) : client.searchPublic(q).catch(() => []),
      ]);
      if (alive) {
        setPeople(p);
        setRooms(r);
      }
    }, 250);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [q, link, client]);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg(`${t.error}: ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  };

  const joined = (roomId: string) => client.chat(roomId)?.membership === "join";

  return (
    <Screen>
      <Header title={t.search} />
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <Field placeholder={t.searchPlaceholder} value={q} onChangeText={setQ} autoCapitalize="none" autoCorrect={false} testID="search-input" />
        {msg ? <Text style={{ color: c.textMuted, marginTop: 12 }}>{msg}</Text> : null}
        {link ? (
          <>
            <SectionTitle>{t.inviteLinkFound}</SectionTitle>
            <Card style={{ gap: 10 }}>
              <Text style={{ color: c.textMuted }}>{t.inviteLinkNote}</Text>
              {joined(link) ? (
                <Button title={t.write} onPress={() => router.push({ pathname: "/chat/[id]", params: { id: link } })} />
              ) : (
                <Button
                  testID="request-join"
                  title={t.requestJoin}
                  busy={busy === "link"}
                  onPress={() =>
                    run("link", async () => {
                      await client.requestToJoin(link);
                      setMsg(t.requestSent);
                    })
                  }
                />
              )}
            </Card>
          </>
        ) : null}
        {people.length > 0 ? <SectionTitle>{t.people}</SectionTitle> : null}
        {people.map((u) => (
          <View key={u.userId} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 }}>
            <Avatar name={u.displayName} size={40} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontWeight: "600" }}>{u.displayName}</Text>
              <Text style={{ color: c.textMuted }}>{u.userId.split(":")[0]}</Text>
            </View>
            <Button
              testID={`write-${u.userId.split(":")[0]}`}
              title={t.write}
              kind="secondary"
              busy={busy === u.userId}
              disabled={!client.e2ee}
              onPress={() =>
                run(u.userId, async () => {
                  const id = await client.openDirect(u.userId);
                  router.push({ pathname: "/chat/[id]", params: { id } });
                })
              }
            />
          </View>
        ))}
        {rooms.length > 0 ? <SectionTitle>{t.channels}</SectionTitle> : null}
        {rooms.map((r) => (
          <View key={r.roomId} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 }}>
            <Avatar name={r.name} size={40} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontWeight: "600" }}>{r.name}</Text>
              <Text style={{ color: c.textMuted }} numberOfLines={1}>
                {t.subscribersCount(r.members)}
                {r.topic ? ` · ${r.topic}` : ""}
              </Text>
            </View>
            {joined(r.roomId) ? (
              <Button title={t.write} kind="secondary" onPress={() => router.push({ pathname: "/chat/[id]", params: { id: r.roomId } })} />
            ) : (
              <Button
                testID={`subscribe-${r.name}`}
                title={t.subscribe}
                busy={busy === r.roomId}
                onPress={() =>
                  run(r.roomId, async () => {
                    const id = await client.join(r.roomId);
                    router.push({ pathname: "/chat/[id]", params: { id } });
                  })
                }
              />
            )}
          </View>
        ))}
        {local.length > 0 ? <SectionTitle>{t.messagesSection}</SectionTitle> : null}
        {local.map((h) => (
          <Pressable
            key={h.message.id}
            testID={`found-${h.message.body.slice(0, 30)}`}
            onPress={() => router.push({ pathname: "/chat/[id]", params: { id: h.roomId } })}
            style={{ paddingVertical: 8, gap: 2 }}
          >
            <Text style={{ color: c.textMuted, fontSize: 12 }}>
              {h.roomName} · {h.message.senderName}
            </Text>
            <Text style={{ color: c.text }} numberOfLines={2}>
              {h.message.body}
            </Text>
          </Pressable>
        ))}
        {q.trim() && !link && people.length === 0 && rooms.length === 0 && local.length === 0 ? <Empty text={t.nothingFound} /> : null}
      </ScrollView>
    </Screen>
  );
}

export default authed(Search);
