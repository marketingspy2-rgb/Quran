import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Body, Card, Muted, ProgressBar, Title } from "../../components/ui.tsx";
import { ayahCount, SURAHS, toArabicDigits } from "../../data/quran.ts";
import {
  BADGE_DESCRIPTIONS,
  BADGE_NAMES,
  getStreak,
  isAyahRead,
  MILESTONE_NAMES,
  TOTAL_AYAHS,
  type BadgeId,
  type MilestoneId,
} from "../../engine/index.ts";
import { useEngine } from "../../state/EngineProvider.tsx";
import { colors } from "../../theme.ts";

const BADGES = Object.keys(BADGE_NAMES) as BadgeId[];
const MILESTONES = Object.keys(MILESTONE_NAMES) as MilestoneId[];

export default function JourneyScreen() {
  const { engine, today } = useEngine();
  const prefs = engine.prefs;
  const streak = getStreak(engine, today);

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Card>
        <Title>خريطة المصحف</Title>
        <Muted>كل مربع سورة، ويزداد لونه كلما قرأت منها في هذه الختمة.</Muted>
        <View style={styles.map} accessible accessibilityLabel={`قرأت ${toArabicDigits(engine.readCount)} آية من ${toArabicDigits(TOTAL_AYAHS)} في هذه الختمة`}>
          {SURAHS.map((s) => {
            let read = 0;
            for (let a = 1; a <= s.ayahCount; a++) if (isAyahRead(engine, s.number, a)) read++;
            const ratio = read / s.ayahCount;
            return (
              <View
                key={s.number}
                style={[
                  styles.cell,
                  ratio > 0 && { backgroundColor: colors.primary, opacity: 0.25 + ratio * 0.75 },
                ]}
              />
            );
          })}
        </View>
        <ProgressBar value={engine.readCount / TOTAL_AYAHS} />
        {prefs.showNumbers ? (
          <Muted>
            {toArabicDigits(engine.readCount)} من {toArabicDigits(TOTAL_AYAHS)} آية
            {engine.khatmaCount > 0 ? ` · الختمات: ${toArabicDigits(engine.khatmaCount)}` : ""}
          </Muted>
        ) : null}
      </Card>

      {prefs.gamificationEnabled ? (
        <Card>
          <Title>المراحل</Title>
          {MILESTONES.map((m) => {
            const reached = !!engine.milestones[m];
            return (
              <View key={m} style={styles.line}>
                <Text style={[styles.check, reached && { color: colors.primary }]}>{reached ? "●" : "○"}</Text>
                <Body style={!reached && { color: colors.muted }}>{MILESTONE_NAMES[m]}</Body>
              </View>
            );
          })}
        </Card>
      ) : null}

      {prefs.gamificationEnabled && prefs.showBadges ? (
        <Card>
          <Title>الأوسمة</Title>
          {BADGES.map((b) => {
            const earned = !!engine.badges[b];
            return (
              <View key={b} style={[styles.badge, earned && styles.badgeEarned]}>
                <Body style={{ fontWeight: "600", color: earned ? colors.text : colors.muted }}>
                  {BADGE_NAMES[b]}
                </Body>
                <Muted>{BADGE_DESCRIPTIONS[b]}</Muted>
                {b === "contemplator" && !earned ? <Muted>يتاح مع إضافة التفسير قريبًا.</Muted> : null}
              </View>
            );
          })}
        </Card>
      ) : null}

      {prefs.gamificationEnabled && prefs.showNumbers ? (
        <Card>
          <Title>المداومة</Title>
          <Body>أسابيع متتالية: {toArabicDigits(streak.currentWeeks)}</Body>
          <Muted>أفضل مداومة بالأسابيع: {toArabicDigits(streak.bestWeeks)} · النور: {toArabicDigits(engine.noorTotal)}</Muted>
          <Muted>مجموع ما قرأت: {ayahCount(engine.totalAyahsRead)}</Muted>
        </Card>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14, paddingBottom: 32 },
  map: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  cell: {
    width: 22,
    height: 22,
    borderRadius: 4,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  line: { flexDirection: "row", alignItems: "center", gap: 10 },
  check: { fontSize: 16, color: colors.border },
  badge: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 2,
  },
  badgeEarned: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
});
