import { Tabs } from "expo-router/js-tabs";
import { Text, type ColorValue } from "react-native";
import { colors } from "../../theme.ts";

const icon = (glyph: string) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <Text style={{ fontSize: 18, color }}>{glyph}</Text>;
  };

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { color: colors.text },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "اليوم", tabBarIcon: icon("☀") }} />
      <Tabs.Screen name="surahs" options={{ title: "المصحف", tabBarIcon: icon("☰") }} />
      <Tabs.Screen name="journey" options={{ title: "رحلتي", tabBarIcon: icon("✦") }} />
      <Tabs.Screen name="settings" options={{ title: "الإعدادات", tabBarIcon: icon("⚙") }} />
    </Tabs>
  );
}
