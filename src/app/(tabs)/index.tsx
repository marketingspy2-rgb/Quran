import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { Body, Button, Card, Chip, Muted, ProgressBar, Title } from "../../components/ui.tsx";
import { WeekDots } from "../../components/WeekDots.tsx";
import { ayahCount, SURAHS, toArabicDigits } from "../../data/quran.ts";
import { getStreak, goalSuggestion, weeklySummary } from "../../engine/index.ts";
import { useEngine } from "../../state/EngineProvider.tsx";
import { colors } from "../../theme.ts";

const GOAL_CHOICES = [1, 5, 10, 20];

export default function TodayScreen() {
  const { ready, engine, settings, today, dispatch, updateSettings } = useEngine();
  const [choice, setChoice] = useState(5);

  if (!ready) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const goal = engine.goal;
  const prefs = engine.prefs;
  const gamified = prefs.gamificationEnabled;

  if (!goal) {
    return (
      <ScrollView contentContainerStyle={styles.page}>
        <Card>
          <Title>أهلًا بك</Title>
          <Body>ابدأ بما تستطيع المداومة عليه، ولو آية واحدة في اليوم.</Body>
          <Muted>كم آية تريد أن تقرأ يوميًا؟ يمكنك تغييره متى شئت.</Muted>
          <View style={styles.chips}>
            {GOAL_CHOICES.map((n) => (
              <Chip
                key={n}
                label={n === 1 ? "آية" : ayahCount(n)}
                active={choice === n}
                onPress={() => setChoice(n)}
              />
            ))}
          </View>
          <Button
            label="ابدأ"
            onPress={() => {
              dispatch({ type: "goal_set", goal: { unit: "ayah", amount: choice } });
              updateSettings({ onboarded: true });
            }}
          />
        </Card>
      </ScrollView>
    );
  }

  const day = engine.daily[today];
  const done = day?.ayahs ?? 0;
  const met = day?.goalMet ?? false;
  const position = settings.lastPosition ?? { surah: 1, ayah: 1 };
  const surahName = SURAHS[position.surah - 1]?.name ?? "";
  const streak = getStreak(engine, today);
  const summary = weeklySummary(engine, today);
  const suggestion =
    gamified && settings.dismissedSuggestionDate !== today ? goalSuggestion(engine, today) : null;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Card>
        <Title>ورد اليوم</Title>
        <ProgressBar value={done / goal.amount} />
        {prefs.showNumbers ? (
          <Muted>
            {met
              ? `تم ورد اليوم: ${ayahCount(done)}. تقبل الله منك.`
              : `قرأت ${toArabicDigits(done)} من ${ayahCount(goal.amount)}`}
          </Muted>
        ) : (
          <Muted>{met ? "تم ورد اليوم. تقبل الله منك." : "وردك ينتظرك، ولو آية واحدة."}</Muted>
        )}
        <Button
          label={done > 0 ? "أكمل القراءة" : "ابدأ القراءة"}
          accessibilityHint={`سورة ${surahName}`}
          onPress={() => router.push(`/reader/${position.surah}?ayah=${position.ayah}`)}
        />
        <Muted>تكمل من سورة {surahName}، الآية {toArabicDigits(position.ayah)}</Muted>
      </Card>

      <Card>
        <Title>هذا الأسبوع</Title>
        <WeekDots engine={engine} today={today} />
        <Muted>يكفي خمسة أيام من سبعة، والأيام التي تسجلها عذرًا لا تُحسب عليك.</Muted>
        {gamified && prefs.showNumbers && streak.currentWeeks > 0 ? (
          <Body>
            أسابيع متتالية: {toArabicDigits(streak.currentWeeks)}
          </Body>
        ) : null}
        {summary.activeDays > 0 && prefs.showNumbers ? <Muted>{toArabicDigits(summary.text)}</Muted> : null}
      </Card>

      {gamified && prefs.showNumbers ? (
        <Card style={styles.row}>
          <Body>النور</Body>
          <Title style={{ color: colors.accent }}>{toArabicDigits(engine.noorTotal)}</Title>
        </Card>
      ) : null}

      {suggestion ? (
        <Card style={{ backgroundColor: colors.accentSoft }}>
          <Body>
            {suggestion.kind === "increase"
              ? `ما شاء الله، داومت على وردك أسبوعين. هل تريد زيادته إلى ${ayahCount(suggestion.goal.amount)}؟`
              : `ورد أصغر قد يكون أيسر للمداومة. هل تريد جعله ${ayahCount(suggestion.goal.amount)}؟`}
          </Body>
          <View style={styles.actions}>
            <Button
              label="نعم"
              onPress={() => dispatch({ type: "goal_set", goal: suggestion.goal })}
            />
            <Button
              label="ليس الآن"
              variant="secondary"
              onPress={() => updateSettings({ dismissedSuggestionDate: today })}
            />
          </View>
        </Card>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14, paddingBottom: 32 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  actions: { flexDirection: "row", gap: 10 },
});
