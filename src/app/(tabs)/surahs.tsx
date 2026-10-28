import { router } from "expo-router";
import { useMemo } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { ayahCount, SURAHS, toArabicDigits } from "../../data/quran.ts";
import { completedSurahs, isAyahRead } from "../../engine/index.ts";
import { useEngine } from "../../state/EngineProvider.tsx";
import { colors, radius } from "../../theme.ts";

export default function SurahsScreen() {
  const { engine } = useEngine();
  const completed = useMemo(() => new Set(completedSurahs(engine)), [engine]);

  return (
    <FlatList
      data={SURAHS}
      keyExtractor={(s) => String(s.number)}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => {
        let readInSurah = 0;
        for (let a = 1; a <= item.ayahCount; a++) if (isAyahRead(engine, item.number, a)) readInSurah++;
        const done = completed.has(item.number);
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`سورة ${item.name}، ${ayahCount(item.ayahCount)}${done ? "، مقروءة في هذه الختمة" : ""}`}
            onPress={() => router.push(`/reader/${item.number}`)}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
          >
            <View style={[styles.number, done && styles.numberDone]}>
              <Text style={[styles.numberText, done && { color: "#fff" }]}>{toArabicDigits(item.number)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.meta}>
                {item.type} · {ayahCount(item.ayahCount)}
                {readInSurah > 0 && !done ? ` · قرأت ${toArabicDigits(readInSurah)}` : ""}
              </Text>
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    minHeight: 60,
  },
  number: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  numberDone: { backgroundColor: colors.primary, borderColor: colors.primary },
  numberText: { color: colors.text, fontSize: 15 },
  name: { fontSize: 18, color: colors.text, fontWeight: "600" },
  meta: { fontSize: 13, color: colors.muted, marginTop: 2 },
});
