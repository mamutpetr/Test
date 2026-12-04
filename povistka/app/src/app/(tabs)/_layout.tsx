import { Tabs } from "expo-router/tabs";
import { useTheme } from "../../lib/theme";
import { useT } from "../../lib/i18n";
import { Icon } from "../../ui/icons";

export default function TabsLayout() {
  const { c } = useTheme();
  const { t } = useT();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.textMuted,
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.border },
        sceneStyle: { backgroundColor: c.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t.inbox, tabBarButtonTestID: "tab-inbox", tabBarIcon: ({ color }) => <Icon name="inbox" color={String(color)} /> }} />
      <Tabs.Screen
        name="communities"
        options={{ title: t.communities, tabBarButtonTestID: "tab-communities", tabBarIcon: ({ color }) => <Icon name="communities" color={String(color)} /> }}
      />
      <Tabs.Screen name="search" options={{ title: t.search, tabBarButtonTestID: "tab-search", tabBarIcon: ({ color }) => <Icon name="search" color={String(color)} /> }} />
    </Tabs>
  );
}
