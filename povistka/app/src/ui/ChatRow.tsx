import { Pressable, Text, View } from "react-native";
import type { ChatSummary } from "@povistka/core";
import { useTheme } from "../lib/theme";
import { useT } from "../lib/i18n";
import { Avatar, Button, formatTime, Pill } from "./kit";
import { Icon } from "./icons";

export function ChatRow({
  chat,
  onPress,
  onAccept,
  onDecline,
}: {
  chat: ChatSummary;
  onPress: () => void;
  onAccept?: () => void;
  onDecline?: () => void;
}) {
  const { c } = useTheme();
  const { t } = useT();
  const invite = chat.membership === "invite";
  return (
    <Pressable
      testID={`chat-row-${chat.name}`}
      onPress={invite ? undefined : onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 11,
        alignItems: "center",
        backgroundColor: pressed ? c.surfaceAlt : "transparent",
      })}
    >
      <Avatar name={chat.name} />
      <View style={{ flex: 1, gap: 3 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          {chat.kind === "channel" ? <Icon name="megaphone" color={c.textMuted} size={14} /> : null}
          {chat.encrypted ? <Icon name="lock" color={c.textMuted} size={12} /> : null}
          <Text numberOfLines={1} style={{ color: c.text, fontWeight: "600", fontSize: 16, flexShrink: 1 }}>
            {chat.name}
          </Text>
          {invite ? <Pill text={t.invitation} tone="accent" /> : null}
          <View style={{ flex: 1 }} />
          {chat.lastMessage ? <Text style={{ color: c.textMuted, fontSize: 12 }}>{formatTime(chat.lastMessage.ts)}</Text> : null}
        </View>
        {invite ? (
          <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
            <Button title={t.accept} onPress={() => onAccept?.()} style={{ paddingVertical: 6, minHeight: 34 }} testID={`accept-${chat.name}`} />
            <Button title={t.decline} kind="secondary" onPress={() => onDecline?.()} style={{ paddingVertical: 6, minHeight: 34 }} />
          </View>
        ) : (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text numberOfLines={1} style={{ color: c.textMuted, flex: 1 }}>
              {chat.lastMessage ? (chat.kind !== "direct" ? `${chat.lastMessage.senderName}: ` : "") + chat.lastMessage.text : ""}
            </Text>
            {chat.unread > 0 ? (
              <View style={{ backgroundColor: c.accent, borderRadius: 999, minWidth: 22, height: 22, paddingHorizontal: 6, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ color: c.onAccent, fontSize: 12, fontWeight: "700" }}>{chat.unread}</Text>
              </View>
            ) : null}
          </View>
        )}
      </View>
    </Pressable>
  );
}
