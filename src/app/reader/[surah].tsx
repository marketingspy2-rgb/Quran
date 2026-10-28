import { router, Stack, useLocalSearchParams } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Muted } from "../../components/ui.tsx";
import { ayahCount, getAyahs, SURAHS, toArabicDigits } from "../../data/quran.ts";
import { useEngine } from "../../state/EngineProvider.tsx";
import { colors, fonts, radius } from "../../theme.ts";

/**
 * وقت الفجر تقريبي هنا (من 4 إلى 8 صباحًا) لأن التطبيق لا يحسب أوقات الصلاة بعد.
 * يُستبدل بحساب أوقات الصلاة حسب موقع المستخدم لاحقًا.
 */
function isApproximatelyAfterFajr(date: Date): boolean {
  const h = date.getHours();
  return h >= 4 && h < 8;
}

export default function ReaderScreen() {
  const params = useLocalSearchParams<{ surah: string; ayah?: string }>();
  const surah = Math.min(114, Math.max(1, Number(params.surah) || 1));
  const info = SURAHS[surah - 1];
  const ayahs = useMemo(() => getAyahs(surah), [surah]);
  const requestedStart = Math.min(info.ayahCount, Math.max(1, Number(params.ayah) || 1));

  const { dispatch, updateSettings, engine } = useEngine();
  const insets = useSafeAreaInsets();
  const [showFrom, setShowFrom] = useState(requestedStart);
  /** أول آية لم تُسجل بعد في هذه الجلسة. */
  const [from, setFrom] = useState(requestedStart);
  const [selected, setSelected] = useState<number | null>(null);
  const lastLogAt = useRef(Date.now());

  const visible = useMemo(
    () => ayahs.slice(showFrom - 1).map((text, i) => ({ text, number: showFrom + i })),
    [ayahs, showFrom],
  );

  const finished = from > info.ayahCount;

  const logReading = (to: number) => {
    if (to < from) return;
    const now = new Date();
    dispatch({
      type: "ayah_read",
      range: { surah, from, to },
      durationSec: Math.round((now.getTime() - lastLogAt.current) / 1000),
      afterFajr: isApproximatelyAfterFajr(now),
    });
    lastLogAt.current = now.getTime();
    const next = to + 1;
    setFrom(next);
    setSelected(null);
    updateSettings({
      lastPosition:
        next <= info.ayahCount ? { surah, ayah: next } : { surah: surah === 114 ? 1 : surah + 1, ayah: 1 },
    });
  };

  const goal = engine.goal;

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: `سورة ${info.name}` }} />
      <FlatList
        data={visible}
        keyExtractor={(a) => String(a.number)}
        contentContainerStyle={[styles.list, { paddingBottom: 120 + insets.bottom }]}
        ListHeaderComponent={
          <View style={styles.header}>
            {showFrom > 1 ? (
              <Button label="عرض الآيات السابقة" variant="secondary" onPress={() => setShowFrom(1)} />
            ) : null}
            <Muted style={{ textAlign: "center" }}>
              اقرأ بتمهل، ثم المس آخر آية قرأتها لتسجيل وردك.
            </Muted>
          </View>
        }
        renderItem={({ item }) => {
          const isSelected = selected === item.number;
          const pending = item.number >= from && selected !== null && item.number <= selected;
          const logged = item.number < from && item.number >= requestedStart;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`الآية ${toArabicDigits(item.number)}`}
              accessibilityHint="المس لتحديد آخر آية قرأتها"
              onPress={() => item.number >= from && setSelected(isSelected ? null : item.number)}
              style={[styles.ayah, pending && styles.pending, isSelected && styles.selected, logged && styles.logged]}
            >
              <Text style={styles.ayahText}>
                {item.text} <Text style={styles.marker}>﴿{toArabicDigits(item.number)}﴾</Text>
              </Text>
            </Pressable>
          );
        }}
        ListFooterComponent={
          finished ? (
            <View style={styles.footer}>
              <Muted style={{ textAlign: "center" }}>أتممت سورة {info.name}.</Muted>
              {surah < 114 ? (
                <Button
                  label={`سورة ${SURAHS[surah].name}`}
                  onPress={() => router.replace(`/reader/${surah + 1}`)}
                />
              ) : null}
            </View>
          ) : undefined
        }
      />
      {selected !== null ? (
        <View style={[styles.bar, { paddingBottom: 12 + insets.bottom }]}>
          <Button
            label={
              selected === from
                ? `سجّل الآية ${toArabicDigits(from)}`
                : `سجّل من الآية ${toArabicDigits(from)} إلى ${toArabicDigits(selected)}`
            }
            onPress={() => logReading(selected)}
          />
          {goal ? (
            <Muted style={{ textAlign: "center" }}>
              {ayahCount(selected - from + 1)}
            </Muted>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 6 },
  header: { gap: 10, marginBottom: 8 },
  ayah: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: radius },
  pending: { backgroundColor: colors.primarySoft },
  selected: { backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: colors.primary },
  logged: { opacity: 0.75 },
  ayahText: {
    fontFamily: fonts.quranFamily,
    fontSize: fonts.quranSize,
    lineHeight: fonts.quranLineHeight,
    color: colors.text,
    textAlign: "right",
    writingDirection: "rtl",
  },
  marker: { color: colors.accent, fontSize: 20 },
  footer: { gap: 12, paddingVertical: 20 },
  bar: {
    position: "absolute",
    start: 0,
    end: 0,
    bottom: 0,
    padding: 12,
    gap: 6,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
