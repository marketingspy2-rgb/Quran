import { useEffect } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useEngine } from "../state/EngineProvider.tsx";
import { colors, radius } from "../theme.ts";

/** يعرض نتائج المحرك واحدة تلو الأخرى، بهدوء، وتختفي وحدها بعد ثوانٍ. */
export function NoticeBanner() {
  const { notices, dismissNotice } = useEngine();
  const insets = useSafeAreaInsets();
  const current = notices[0];

  useEffect(() => {
    if (!current) return;
    const t = setTimeout(() => dismissNotice(current.id), 4000);
    return () => clearTimeout(t);
  }, [current, dismissNotice]);

  if (!current) return null;
  return (
    <Pressable
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      onPress={() => dismissNotice(current.id)}
      style={[styles.banner, { top: insets.top + 8 }]}
    >
      <Text style={styles.text}>{current.text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: "absolute",
    start: 16,
    end: 16,
    backgroundColor: colors.primary,
    borderRadius: radius,
    paddingVertical: 14,
    paddingHorizontal: 18,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
    zIndex: 100,
  },
  text: { color: "#fff", fontSize: 16, textAlign: "center" },
});
