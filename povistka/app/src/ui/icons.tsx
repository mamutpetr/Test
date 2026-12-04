import { View } from "react-native";

/**
 * Повістка's own line icons, drawn with plain Views so they render the same
 * on Android, iOS and web without an icon font.
 */
export type IconName = "inbox" | "communities" | "search" | "back" | "send" | "plus" | "lock" | "megaphone" | "more" | "person";

export function Icon({ name, color, size = 24 }: { name: IconName; color: string; size?: number }) {
  const s = size;
  const line = Math.max(2, Math.round(s / 12));
  switch (name) {
    case "inbox":
      return (
        <View style={{ width: s, height: s, alignItems: "center", justifyContent: "center" }}>
          <View style={{ width: s * 0.82, height: s * 0.66, borderWidth: line, borderColor: color, borderRadius: s * 0.14 }} />
          <View style={{ position: "absolute", width: s * 0.4, height: s * 0.2, borderBottomWidth: line, borderLeftWidth: line, borderRightWidth: line, borderColor: color, borderBottomLeftRadius: s * 0.08, borderBottomRightRadius: s * 0.08, top: s * 0.4 }} />
        </View>
      );
    case "communities":
      return (
        <View style={{ width: s, height: s }}>
          <View style={{ position: "absolute", left: s * 0.08, top: s * 0.28, width: s * 0.42, height: s * 0.42, borderRadius: s, borderWidth: line, borderColor: color }} />
          <View style={{ position: "absolute", right: s * 0.08, top: s * 0.28, width: s * 0.42, height: s * 0.42, borderRadius: s, borderWidth: line, borderColor: color }} />
          <View style={{ position: "absolute", left: s * 0.29, top: s * 0.06, width: s * 0.42, height: s * 0.42, borderRadius: s, borderWidth: line, borderColor: color }} />
        </View>
      );
    case "search":
      return (
        <View style={{ width: s, height: s }}>
          <View style={{ position: "absolute", left: s * 0.1, top: s * 0.1, width: s * 0.58, height: s * 0.58, borderRadius: s, borderWidth: line, borderColor: color }} />
          <View style={{ position: "absolute", left: s * 0.6, top: s * 0.68, width: s * 0.32, height: line, backgroundColor: color, transform: [{ rotate: "45deg" }] }} />
        </View>
      );
    case "back":
      return (
        <View style={{ width: s, height: s, justifyContent: "center" }}>
          <View style={{ marginLeft: s * 0.3, width: s * 0.45, height: s * 0.45, borderLeftWidth: line, borderBottomWidth: line, borderColor: color, transform: [{ rotate: "45deg" }] }} />
        </View>
      );
    case "send":
      return (
        <View style={{ width: s, height: s, alignItems: "center", justifyContent: "center" }}>
          <View style={{ width: 0, height: 0, borderTopWidth: s * 0.36, borderBottomWidth: s * 0.36, borderLeftWidth: s * 0.66, borderTopColor: "transparent", borderBottomColor: "transparent", borderLeftColor: color, marginLeft: s * 0.12 }} />
        </View>
      );
    case "plus":
      return (
        <View style={{ width: s, height: s, alignItems: "center", justifyContent: "center" }}>
          <View style={{ position: "absolute", width: s * 0.7, height: line, backgroundColor: color, borderRadius: line }} />
          <View style={{ position: "absolute", width: line, height: s * 0.7, backgroundColor: color, borderRadius: line }} />
        </View>
      );
    case "lock":
      return (
        <View style={{ width: s, height: s, alignItems: "center" }}>
          <View style={{ width: s * 0.5, height: s * 0.5, borderWidth: line, borderBottomWidth: 0, borderColor: color, borderTopLeftRadius: s, borderTopRightRadius: s, marginTop: s * 0.04 }} />
          <View style={{ width: s * 0.76, height: s * 0.46, backgroundColor: color, borderRadius: s * 0.1, marginTop: -s * 0.02 }} />
        </View>
      );
    case "megaphone":
      return (
        <View style={{ width: s, height: s, flexDirection: "row", alignItems: "center" }}>
          <View style={{ width: s * 0.24, height: s * 0.34, backgroundColor: color, borderRadius: 2 }} />
          <View style={{ width: 0, height: 0, borderTopWidth: s * 0.36, borderBottomWidth: s * 0.36, borderRightWidth: s * 0.6, borderTopColor: "transparent", borderBottomColor: "transparent", borderRightColor: color, transform: [{ scaleX: -1 }] }} />
        </View>
      );
    case "more":
      return (
        <View style={{ width: s, height: s, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: s * 0.1 }}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={{ width: s * 0.16, height: s * 0.16, borderRadius: s, backgroundColor: color }} />
          ))}
        </View>
      );
    case "person":
      return (
        <View style={{ width: s, height: s, alignItems: "center" }}>
          <View style={{ width: s * 0.42, height: s * 0.42, borderRadius: s, borderWidth: line, borderColor: color, marginTop: s * 0.06 }} />
          <View style={{ width: s * 0.78, height: s * 0.36, borderTopLeftRadius: s, borderTopRightRadius: s, borderWidth: line, borderBottomWidth: 0, borderColor: color, marginTop: s * 0.06 }} />
        </View>
      );
  }
}
