import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Clipboard from "expo-clipboard";
import { ADMIN_LEVEL, type Message } from "@povistka/core";
import { authed, useClient, useClientState, useSession } from "../../lib/session";
import { useTheme } from "../../lib/theme";
import { useT } from "../../lib/i18n";
import { kv } from "../../lib/storage";
import { Button, Empty, formatTime, Header, Screen } from "../../ui/kit";
import { Icon } from "../../ui/icons";
import { ChatImage, pickImage } from "../../ui/media";

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🔥"];

type Tab = "talk" | "announcements";

function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const roomId = String(id);
  const client = useClient();
  const { setActiveRoom } = useSession();
  const router = useRouter();
  const { c } = useTheme();
  const { t } = useT();
  const chat = useClientState((cl) => cl.chat(roomId));
  const all = useClientState((cl) => cl.messages(roomId));
  const [tab, setTab] = useState<Tab>("talk");
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [editing, setEditing] = useState<Message | null>(null);
  const [selected, setSelected] = useState<Message | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [forwarding, setForwarding] = useState<Message | null>(null);

  useEffect(() => {
    setActiveRoom(roomId);
    return () => setActiveRoom(null);
  }, [roomId, setActiveRoom]);

  const lastId = all[all.length - 1]?.id;
  useEffect(() => {
    if (chat?.membership === "join") void client.markRead(roomId);
  }, [lastId, chat?.membership, client, roomId]);

  useEffect(() => {
    if (chat?.kind === "channel") setTab("announcements");
  }, [chat?.kind]);

  if (!chat) {
    return (
      <Screen>
        <Header title="…" back />
        <Empty text={t.loading} />
      </Screen>
    );
  }

  const isAdmin = chat.myPowerLevel >= ADMIN_LEVEL;
  const pinnedMsg = chat.pinned.length ? all.find((m) => m.id === chat.pinned[0]) : undefined;
  const canPin = isAdmin || chat.kind === "direct";
  const isGroup = chat.kind === "group";
  const isChannel = chat.kind === "channel";
  const shown = isGroup ? all.filter((m) => (tab === "announcements" ? m.kind === "announcement" : m.kind !== "announcement")) : all;
  const cryptoBlocked = chat.encrypted && !client.e2ee;
  const canPost = !cryptoBlocked && (isChannel ? isAdmin : isGroup && tab === "announcements" ? isAdmin : true);

  const subtitle = isChannel
    ? `${t.publicChannel} · ${t.subscribersCount(chat.memberCount)}`
    : chat.encrypted && client.e2ee
      ? `🔒 ${t.e2ee}${isGroup ? ` · ${t.membersCount(chat.memberCount)}` : ""}`
      : isGroup
        ? t.membersCount(chat.memberCount)
        : undefined;

  return (
    <Screen>
      <Header
        title={chat.name}
        subtitle={subtitle}
        back
        onTitlePress={() => router.push({ pathname: "/info/[id]", params: { id: roomId } })}
        right={
          <Pressable testID="open-info" accessibilityLabel={t.info} onPress={() => router.push({ pathname: "/info/[id]", params: { id: roomId } })} hitSlop={10}>
            <Icon name="more" color={c.text} />
          </Pressable>
        }
      />
      {isGroup ? (
        <View style={{ flexDirection: "row", padding: 8, gap: 8, borderBottomWidth: 1, borderBottomColor: c.border }}>
          {(["talk", "announcements"] as Tab[]).map((k) => {
            const count = k === "announcements" ? all.filter((m) => m.kind === "announcement").length : 0;
            return (
              <Pressable
                key={k}
                testID={`tab-${k}`}
                onPress={() => setTab(k)}
                style={{ flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: "center", backgroundColor: tab === k ? c.accentSoft : "transparent" }}
              >
                <Text style={{ color: tab === k ? c.accent : c.textMuted, fontWeight: "700" }}>
                  {k === "talk" ? t.talk : t.announcements}
                  {count > 0 ? ` · ${count}` : ""}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {pinnedMsg ? (
        <View testID="pinned-banner" style={{ flexDirection: "row", gap: 8, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: c.surface, borderBottomWidth: 1, borderBottomColor: c.border }}>
          <View style={{ width: 3, backgroundColor: c.accent, borderRadius: 2 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.accent, fontWeight: "700", fontSize: 12 }}>{t.pinned}</Text>
            <Text numberOfLines={1} style={{ color: c.text }}>
              {pinnedMsg.body || "📷"}
            </Text>
          </View>
        </View>
      ) : null}
      {cryptoBlocked ? <Text style={{ backgroundColor: c.surfaceAlt, color: c.textMuted, padding: 10, fontSize: 13 }}>{t.e2eeUnavailable}</Text> : null}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <FlatList
          testID="timeline"
          inverted
          data={[...shown].reverse()}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 12, gap: 6, flexGrow: 1 }}
          ListEmptyComponent={<Empty text={isGroup && tab === "announcements" ? t.noAnnouncements : t.noMessages} />}
          ListFooterComponent={
            <Button title={t.loadOlder} kind="ghost" onPress={() => void client.loadOlder(roomId)} style={{ alignSelf: "center" }} />
          }
          renderItem={({ item }) => (
            <Bubble
              m={item}
              mine={item.sender === client.userId}
              showSender={chat.kind !== "direct"}
              onPress={() => setSelected(item)}
              onReact={(key) => void client.react(roomId, item.id, key)}
              onRetry={() => void client.retryFailed(roomId)}
            />
          )}
        />
        {canPost ? (
          <Composer
            roomId={roomId}
            announcement={(isGroup && tab === "announcements") || isChannel}
            channel={isChannel}
            replyTo={replyTo}
            editing={editing}
            onClear={() => {
              setReplyTo(null);
              setEditing(null);
            }}
          />
        ) : isChannel ? (
          <Text style={{ color: c.textMuted, textAlign: "center", padding: 14, borderTopWidth: 1, borderTopColor: c.border }}>{t.onlyAdminsPost}</Text>
        ) : null}
      </KeyboardAvoidingView>
      {toast ? (
        <Pressable onPress={() => setToast(null)} style={{ position: "absolute", bottom: 90, alignSelf: "center", backgroundColor: c.text, borderRadius: 12, padding: 10 }}>
          <Text style={{ color: c.bg }}>{toast}</Text>
        </Pressable>
      ) : null}
      <ForwardPicker
        m={forwarding}
        fromRoomId={roomId}
        onClose={() => setForwarding(null)}
        onDone={(toId) => {
          setForwarding(null);
          router.push({ pathname: "/chat/[id]", params: { id: toId } });
        }}
        onError={(e) => {
          setForwarding(null);
          setToast(e);
        }}
      />
      <Actions
        m={selected}
        mine={selected?.sender === client.userId}
        canModerate={isAdmin}
        canReply={canPost}
        pinned={!!selected && chat.pinned.includes(selected.id)}
        canPin={canPin}
        onPin={(m, pin) => void client.setPinned(roomId, m.id, pin).catch((e: Error) => setToast(e.message))}
        onForward={(m) => setForwarding(m)}
        onClose={() => setSelected(null)}
        onReply={(m) => {
          setEditing(null);
          setReplyTo(m);
        }}
        onEdit={(m) => {
          setReplyTo(null);
          setEditing(m);
        }}
        onReact={(m, key) => void client.react(roomId, m.id, key)}
        onDelete={(m) => void client.remove(roomId, m.id)}
        onCopy={(m) => {
          void Clipboard.setStringAsync(m.body);
          setToast(t.copied);
        }}
        onReport={(m) => {
          void client.report(roomId, m.id, "user report").then(() => setToast(t.reported));
        }}
      />
    </Screen>
  );
}

function Bubble({
  m,
  mine,
  showSender,
  onPress,
  onReact,
  onRetry,
}: {
  m: Message;
  mine: boolean;
  showSender: boolean;
  onPress: () => void;
  onReact: (key: string) => void;
  onRetry: () => void;
}) {
  const { c } = useTheme();
  const { t } = useT();
  const announcement = m.kind === "announcement";
  const bg = announcement ? c.surface : mine ? c.bubbleMine : c.bubbleOther;
  const fg = announcement ? c.text : mine ? c.bubbleMineText : c.text;
  return (
    <View style={{ alignItems: announcement ? "stretch" : mine ? "flex-end" : "flex-start" }}>
      <Pressable
        testID={`msg-${m.body.slice(0, 40)}`}
        // Actions need the server event ID: wait until the message is actually sent.
        onPress={m.failed ? onRetry : m.pending ? undefined : onPress}
        onLongPress={m.pending ? undefined : onPress}
        style={{
          maxWidth: announcement ? undefined : "82%",
          backgroundColor: bg,
          borderRadius: 16,
          borderBottomRightRadius: mine && !announcement ? 4 : 16,
          borderBottomLeftRadius: !mine && !announcement ? 4 : 16,
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderWidth: announcement ? 1 : mine ? 0 : 1,
          borderColor: announcement ? c.accent : c.border,
          borderLeftWidth: announcement ? 4 : mine ? 0 : 1,
          opacity: m.pending ? 0.7 : 1,
          gap: 4,
        }}
      >
        {announcement ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Icon name="megaphone" color={c.accent} size={14} />
            <Text style={{ color: c.accent, fontWeight: "700", fontSize: 12 }}>{t.announcements}</Text>
          </View>
        ) : null}
        {showSender && !mine ? <Text style={{ color: c.accent, fontWeight: "700", fontSize: 13 }}>{m.senderName}</Text> : null}
        {m.forwarded ? <Text style={{ color: fg, opacity: 0.7, fontSize: 12, fontStyle: "italic" }}>↪ {t.forwarded}</Text> : null}
        {m.replyTo ? (
          <View style={{ borderLeftWidth: 3, borderLeftColor: c.accent, paddingLeft: 8, opacity: 0.85 }}>
            <Text style={{ color: fg, fontWeight: "700", fontSize: 12 }}>{m.replyTo.senderName}</Text>
            <Text style={{ color: fg, fontSize: 13 }} numberOfLines={2}>
              {m.replyTo.body}
            </Text>
          </View>
        ) : null}
        {m.kind === "image" && m.image ? <ChatImage image={m.image} /> : null}
        {m.kind === "text" || announcement ? <Text style={{ color: fg, fontSize: 16, lineHeight: 22 }}>{m.body}</Text> : null}
        {m.kind === "undecryptable" ? <Text style={{ color: fg, fontStyle: "italic", opacity: 0.7 }}>🔒 {t.undecryptable}</Text> : null}
        {m.kind === "unsupported" ? <Text style={{ color: fg, fontStyle: "italic", opacity: 0.7 }}>{t.unsupported}</Text> : null}
        <Text style={{ color: fg, opacity: 0.6, fontSize: 11, alignSelf: "flex-end" }}>
          {m.edited ? `${t.edited} · ` : ""}
          {m.failed ? t.notSent : m.pending ? t.sending : formatTime(m.ts)}
        </Text>
      </Pressable>
      {m.reactions.length > 0 ? (
        <View testID={`reactions-${m.body.slice(0, 40)}`} style={{ flexDirection: "row", gap: 4, marginTop: 3, flexWrap: "wrap" }}>
          {m.reactions.map((r) => (
            <Pressable
              key={r.key}
              testID={`reaction-${r.key}-${r.count}`}
              onPress={() => onReact(r.key)}
              style={{ flexDirection: "row", gap: 3, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: r.mine ? c.accentSoft : c.surfaceAlt, borderWidth: 1, borderColor: r.mine ? c.accent : c.border }}
            >
              <Text>{r.key}</Text>
              <Text style={{ color: c.text, fontSize: 12 }}>{r.count}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function Actions(props: {
  m: Message | null;
  mine: boolean;
  canModerate: boolean;
  canReply: boolean;
  pinned: boolean;
  canPin: boolean;
  onPin: (m: Message, pin: boolean) => void;
  onForward: (m: Message) => void;
  onClose: () => void;
  onReply: (m: Message) => void;
  onEdit: (m: Message) => void;
  onReact: (m: Message, key: string) => void;
  onDelete: (m: Message) => void;
  onCopy: (m: Message) => void;
  onReport: (m: Message) => void;
}) {
  const { c } = useTheme();
  const { t } = useT();
  const { m, mine } = props;
  if (!m) return null;
  const act = (fn: (m: Message) => void) => () => {
    fn(m);
    props.onClose();
  };
  const items: { label: string; fn: () => void; danger?: boolean; id: string }[] = [];
  if (props.canReply) items.push({ id: "reply", label: t.reply, fn: act(props.onReply) });
  if (m.body) items.push({ id: "copy", label: t.copy, fn: act(props.onCopy) });
  if (m.kind !== "undecryptable" && m.kind !== "unsupported") items.push({ id: "forward", label: t.forward, fn: act(props.onForward) });
  if (props.canPin) items.push({ id: "pin", label: props.pinned ? t.unpin : t.pin, fn: act((mm) => props.onPin(mm, !props.pinned)) });
  if (mine && (m.kind === "text" || m.kind === "announcement")) items.push({ id: "edit", label: t.edit, fn: act(props.onEdit) });
  if (mine || props.canModerate) items.push({ id: "delete", label: t.delete, fn: act(props.onDelete), danger: true });
  if (!mine) items.push({ id: "report", label: t.report, fn: act(props.onReport), danger: true });
  return (
    <Modal transparent animationType="fade" visible onRequestClose={props.onClose}>
      <Pressable style={{ flex: 1, backgroundColor: "#0008", justifyContent: "flex-end" }} onPress={props.onClose}>
        <Pressable style={{ backgroundColor: c.surface, padding: 16, borderTopLeftRadius: 20, borderTopRightRadius: 20, gap: 6 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-around", paddingBottom: 10 }}>
            {QUICK_REACTIONS.map((k) => (
              <Pressable key={k} testID={`react-${k}`} onPress={act((mm) => props.onReact(mm, k))} hitSlop={6}>
                <Text style={{ fontSize: 28 }}>{k}</Text>
              </Pressable>
            ))}
          </View>
          {items.map((it) => (
            <Pressable key={it.id} testID={`action-${it.id}`} onPress={it.fn} style={{ paddingVertical: 13 }}>
              <Text style={{ color: it.danger ? c.danger : c.text, fontSize: 16 }}>{it.label}</Text>
            </Pressable>
          ))}
          <Button title={t.cancel} kind="secondary" onPress={props.onClose} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Composer({
  roomId,
  announcement,
  channel,
  replyTo,
  editing,
  onClear,
}: {
  roomId: string;
  announcement: boolean;
  channel: boolean;
  replyTo: Message | null;
  editing: Message | null;
  onClear: () => void;
}) {
  const client = useClient();
  const { c } = useTheme();
  const { t } = useT();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const draftKey = useMemo(() => `draft.${roomId}.${announcement ? "a" : "t"}`, [roomId, announcement]);
  const loaded = useRef(false);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);

  // Drafts survive navigation and restarts.
  useEffect(() => {
    loaded.current = false;
    void kv.get(draftKey).then((v) => {
      setText(v ?? "");
      loaded.current = true;
    });
  }, [draftKey]);
  useEffect(() => {
    if (!loaded.current || editing) return;
    const h = setTimeout(() => void (text ? kv.set(draftKey, text) : kv.del(draftKey)), 300);
    return () => clearTimeout(h);
  }, [text, draftKey, editing]);
  useEffect(() => {
    if (editing) setText(editing.body);
    if (editing || replyTo) input.current?.focus();
  }, [editing, replyTo]);

  const send = useCallback(async () => {
    const body = text.trim();
    if (!body) return;
    setErr(null);
    setText("");
    try {
      if (editing) await client.edit(roomId, editing.id, body);
      else if (announcement && !channel) await client.sendAnnouncement(roomId, body);
      else await client.sendText(roomId, body, replyTo?.id);
      await kv.del(draftKey);
    } catch (e) {
      // Network errors leave the event in the local queue (shown as "not sent").
      setErr((e as Error).message);
    }
    onClear();
  }, [text, editing, announcement, channel, replyTo, client, roomId, draftKey, onClear]);

  const attach = async () => {
    setErr(null);
    const img = await pickImage();
    if (!img) return;
    setBusy(true);
    try {
      await client.sendImage(roomId, img.bytes, { mimetype: img.mimetype, name: img.name, w: img.w, h: img.h });
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.surface }}>
      {replyTo || editing ? (
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingTop: 8, gap: 8 }}>
          <View style={{ flex: 1, borderLeftWidth: 3, borderLeftColor: c.accent, paddingLeft: 8 }}>
            <Text style={{ color: c.accent, fontWeight: "700", fontSize: 12 }}>{editing ? t.edit : `${t.reply}: ${replyTo?.senderName}`}</Text>
            <Text numberOfLines={1} style={{ color: c.textMuted }}>
              {(editing ?? replyTo)?.body || "📷"}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              if (editing) setText("");
              onClear();
            }}
            hitSlop={10}
          >
            <Text style={{ color: c.textMuted, fontSize: 18 }}>✕</Text>
          </Pressable>
        </View>
      ) : null}
      {err ? <Text style={{ color: c.danger, paddingHorizontal: 12, paddingTop: 6 }}>{err}</Text> : null}
      <View style={{ flexDirection: "row", alignItems: "flex-end", padding: 8, gap: 8 }}>
        {!announcement || channel ? (
          <Pressable testID="attach" accessibilityLabel={t.attach} onPress={attach} disabled={busy} style={{ padding: 8 }}>
            <Icon name="plus" color={busy ? c.textMuted : c.accent} />
          </Pressable>
        ) : null}
        <TextInput
          ref={input}
          testID="composer"
          value={text}
          onChangeText={setText}
          placeholder={announcement ? t.announcementPlaceholder : t.messagePlaceholder}
          placeholderTextColor={c.textMuted}
          multiline
          style={{ flex: 1, color: c.text, backgroundColor: c.bg, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9, fontSize: 16, maxHeight: 140 }}
          onKeyPress={(e) => {
            const ne = e.nativeEvent as { key: string; shiftKey?: boolean };
            if (Platform.OS === "web" && ne.key === "Enter" && !ne.shiftKey) {
              (e as unknown as { preventDefault: () => void }).preventDefault();
              void send();
            }
          }}
        />
        <Pressable testID="send" accessibilityLabel={t.send} onPress={send} disabled={!text.trim()} style={{ backgroundColor: text.trim() ? c.accent : c.surfaceAlt, borderRadius: 999, padding: 9 }}>
          <Icon name="send" color={text.trim() ? c.onAccent : c.textMuted} size={20} />
        </Pressable>
      </View>
    </View>
  );
}

function ForwardPicker({
  m,
  fromRoomId,
  onClose,
  onDone,
  onError,
}: {
  m: Message | null;
  fromRoomId: string;
  onClose: () => void;
  onDone: (roomId: string) => void;
  onError: (msg: string) => void;
}) {
  const client = useClient();
  const { c } = useTheme();
  const { t } = useT();
  if (!m) return null;
  const targets = client
    .chats()
    .filter((ch) => ch.membership === "join" && ch.id !== fromRoomId)
    .filter((ch) => ch.kind !== "channel" || ch.myPowerLevel >= ADMIN_LEVEL)
    .filter((ch) => !ch.encrypted || client.e2ee);
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: "#0008", justifyContent: "flex-end" }} onPress={onClose}>
        <Pressable style={{ backgroundColor: c.surface, padding: 16, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: "70%" }}>
          <Text style={{ color: c.text, fontWeight: "700", fontSize: 17, marginBottom: 8 }}>{t.forwardTo}</Text>
          <FlatList
            data={targets}
            keyExtractor={(x) => x.id}
            renderItem={({ item }) => (
              <Pressable
                testID={`forward-to-${item.name}`}
                style={{ paddingVertical: 12 }}
                onPress={() =>
                  void client
                    .forward(fromRoomId, m.id, item.id)
                    .then(() => onDone(item.id))
                    .catch((e: Error) => onError(e.message))
                }
              >
                <Text style={{ color: c.text, fontSize: 16 }}>
                  {item.kind === "channel" ? "📣 " : item.encrypted ? "🔒 " : ""}
                  {item.name}
                </Text>
              </Pressable>
            )}
          />
          <Button title={t.cancel} kind="secondary" onPress={onClose} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default authed(Chat);
