import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Clipboard from "expo-clipboard";
import { ADMIN_LEVEL, MODERATOR_LEVEL, OWNER_LEVEL, toUserId } from "@povistka/core";
import { authed, useClient, useClientState } from "../../lib/session";
import { useTheme } from "../../lib/theme";
import { useT } from "../../lib/i18n";
import { Avatar, Button, Card, Empty, Field, formatTime, Header, Pill, Screen, SectionTitle } from "../../ui/kit";

function Info() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const roomId = String(id);
  const client = useClient();
  const router = useRouter();
  const { c } = useTheme();
  const { t } = useT();
  const chat = useClientState((cl) => cl.chat(roomId));
  const requests = useClientState((cl) => cl.joinRequests(roomId));
  const members = useClientState((cl) => cl.members(roomId));
  const log = useClientState((cl) => cl.adminLog(roomId));
  const [nick, setNick] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    void client.loadMembers(roomId);
  }, [client, roomId]);

  if (!chat) {
    return (
      <Screen>
        <Header title="…" back />
        <Empty text={t.loading} />
      </Screen>
    );
  }
  const isAdmin = chat.myPowerLevel >= ADMIN_LEVEL && chat.kind !== "direct";
  const link = client.inviteLink(roomId);
  const run = async (fn: () => Promise<unknown>) => {
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg(`${t.error}: ${(e as Error).message}`);
    }
  };
  const roleName = (pl: number) => (pl >= OWNER_LEVEL ? t.owner : pl >= ADMIN_LEVEL ? t.admin : pl >= MODERATOR_LEVEL ? t.moderator : null);

  return (
    <Screen>
      <Header title={chat.name} subtitle={chat.kind === "channel" ? t.publicChannel : t.membersCount(chat.memberCount)} back />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Card style={{ gap: 6 }}>
          <Text style={{ color: c.text, fontWeight: "700" }}>{chat.isPublic ? t.publicChannel : chat.encrypted && client.e2ee ? `🔒 ${t.e2ee}` : chat.name}</Text>
          <Text style={{ color: c.textMuted }}>{chat.isPublic ? t.publicChannelNote : chat.encrypted ? t.e2eeOn : ""}</Text>
          {chat.topic ? <Text style={{ color: c.text }}>{chat.topic}</Text> : null}
        </Card>
        {msg ? <Text style={{ color: c.danger, marginTop: 10 }}>{msg}</Text> : null}

        {chat.kind === "group" && isAdmin ? (
          <>
            <SectionTitle>{t.inviteLink}</SectionTitle>
            <Card style={{ gap: 10 }}>
              <Text testID="invite-link" selectable style={{ color: c.text, fontFamily: "monospace" }}>
                {link}
              </Text>
              <Text style={{ color: c.textMuted, fontSize: 13 }}>{t.inviteLinkNote}</Text>
              <Button title={t.copy} kind="secondary" onPress={() => void Clipboard.setStringAsync(link).then(() => setMsg(t.copied))} />
            </Card>

            <SectionTitle>{t.joinRequests}</SectionTitle>
            {requests.length === 0 ? <Text style={{ color: c.textMuted }}>—</Text> : null}
            {requests.map((r) => (
              <Card key={r.userId} style={{ gap: 8, marginBottom: 8 }}>
                <Text style={{ color: c.text, fontWeight: "600" }}>
                  {r.displayName} <Text style={{ color: c.textMuted }}>{r.userId.split(":")[0]}</Text>
                </Text>
                {r.reason ? <Text style={{ color: c.textMuted }}>«{r.reason}»</Text> : null}
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Button testID={`approve-${r.userId.split(":")[0]}`} title={t.approve} onPress={() => void run(() => client.approve(roomId, r.userId))} style={{ flex: 1 }} />
                  <Button title={t.reject} kind="secondary" onPress={() => void run(() => client.reject(roomId, r.userId))} style={{ flex: 1 }} />
                </View>
              </Card>
            ))}

            <SectionTitle>{t.inviteByNick}</SectionTitle>
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
              <View style={{ flex: 1 }}>
                <Field placeholder="@нік" value={nick} onChangeText={setNick} autoCapitalize="none" />
              </View>
              <Button
                title={t.invite}
                disabled={!nick.trim()}
                onPress={() =>
                  void run(async () => {
                    await client.invite(roomId, toUserId(nick, client.serverName));
                    setNick("");
                  })
                }
              />
            </View>
          </>
        ) : null}

        <SectionTitle>{t.members}</SectionTitle>
        {members.map((m) => {
          const role = roleName(m.powerLevel);
          const canManage = isAdmin && m.userId !== client.userId && m.powerLevel < chat.myPowerLevel;
          return (
            <View key={m.userId} style={{ paddingVertical: 8, gap: 6 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Avatar name={m.displayName} size={36} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontWeight: "600" }}>{m.displayName}</Text>
                  <Text style={{ color: c.textMuted, fontSize: 12 }}>{m.userId.split(":")[0]}</Text>
                </View>
                {role ? <Pill text={role} tone={m.powerLevel >= ADMIN_LEVEL ? "accent" : "muted"} /> : null}
              </View>
              {canManage ? (
                <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap", marginLeft: 46 }}>
                  {m.powerLevel < MODERATOR_LEVEL ? <Button title={t.makeModerator} kind="ghost" onPress={() => void run(() => client.setRole(roomId, m.userId, MODERATOR_LEVEL))} /> : null}
                  {m.powerLevel < ADMIN_LEVEL ? <Button title={t.makeAdmin} kind="ghost" onPress={() => void run(() => client.setRole(roomId, m.userId, ADMIN_LEVEL))} /> : null}
                  {m.powerLevel > 0 ? <Button title={t.removeRole} kind="ghost" onPress={() => void run(() => client.setRole(roomId, m.userId, 0))} /> : null}
                  <Button title={t.ban} kind="danger" onPress={() => void run(() => client.ban(roomId, m.userId))} />
                </View>
              ) : null}
            </View>
          );
        })}

        {isAdmin ? (
          <>
            <SectionTitle>{t.adminLog}</SectionTitle>
            {log.slice(0, 50).map((l, i) => (
              <Text key={i} style={{ color: c.textMuted, paddingVertical: 3 }}>
                {formatTime(l.ts)} · {l.actor}: {l.text}
              </Text>
            ))}
          </>
        ) : null}

        <View style={{ height: 24 }} />
        <Button
          testID="toggle-archive"
          title={chat.archived ? t.unarchive : t.archive}
          kind="secondary"
          onPress={() => void run(() => client.setArchived(roomId, !chat.archived))}
          style={{ marginBottom: 10 }}
        />
        <Button
          title={t.leave}
          kind="danger"
          onPress={() =>
            void run(async () => {
              await client.leave(roomId);
              router.replace("/(tabs)/communities");
            })
          }
        />
      </ScrollView>
    </Screen>
  );
}

export default authed(Info);
