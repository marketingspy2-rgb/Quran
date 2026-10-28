import { StyleSheet, Text, View } from "react-native";
import { addDays, DEFAULT_CONFIG, isExcused, weekStartOf, type EngineState } from "../engine/index.ts";
import { colors } from "../theme.ts";

const DAY_NAMES = ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];

/** أيام الأسبوع: ممتلئ = أُتم الورد، بنفسجي فاتح = عذر، إطار = اليوم. */
export function WeekDots({ engine, today }: { engine: EngineState; today: string }) {
  const start = weekStartOf(today, DEFAULT_CONFIG.weekStartsOn);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  return (
    <View style={styles.row}>
      {days.map((d) => {
        const met = engine.daily[d]?.goalMet;
        const excused = isExcused(engine, d);
        const read = (engine.daily[d]?.ayahs ?? 0) > 0;
        const weekdayIndex = new Date(`${d}T12:00:00Z`).getUTCDay();
        const label = DAY_NAMES[weekdayIndex];
        const status = met ? "أُتم الورد" : excused ? "عذر" : read ? "قراءة" : d > today ? "قادم" : "لا قراءة";
        return (
          <View key={d} style={styles.item} accessible accessibilityLabel={`${label}: ${status}`}>
            <View
              style={[
                styles.dot,
                met && styles.met,
                !met && read && styles.partial,
                excused && styles.excused,
                d === today && styles.today,
              ]}
            />
            <Text style={styles.label}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between" },
  item: { alignItems: "center", gap: 6, flex: 1 },
  dot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  met: { backgroundColor: colors.primary, borderColor: colors.primary },
  partial: { backgroundColor: colors.primarySoft },
  excused: { backgroundColor: colors.excused, borderColor: colors.excused },
  today: { borderWidth: 2, borderColor: colors.accent },
  label: { fontSize: 12, color: colors.muted },
});
