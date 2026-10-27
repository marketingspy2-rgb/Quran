import { useState } from "react";
import { ScrollView, StyleSheet, Switch, View } from "react-native";
import { Body, Button, Card, Chip, Muted, Title } from "../../components/ui.tsx";
import { toArabicDigits } from "../../data/quran.ts";
import { isExcused } from "../../engine/index.ts";
import { useEngine } from "../../state/EngineProvider.tsx";
import { requestReminderPermission } from "../../state/reminders.ts";
import { colors } from "../../theme.ts";

const GOAL_CHOICES = [1, 3, 5, 10, 15, 20, 30];
const REMINDER_HOURS = [5, 7, 13, 17, 20, 22];
const DAY_START_HOURS = [0, 3, 4, 5];

function hourLabel(h: number): string {
  const period = h < 12 ? "ص" : "م";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${toArabicDigits(h12)} ${period}`;
}

function Toggle({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.toggle}>
      <View style={{ flex: 1 }}>
        <Body>{label}</Body>
        {hint ? <Muted>{hint}</Muted> : null}
      </View>
      {/* الاتجاه ثابت حتى لا ينقلب المفتاح خارج مساره في وضع RTL على الويب. */}
      <View style={{ direction: "ltr" }}>
        <Switch
          accessibilityLabel={label}
          value={value}
          onValueChange={onChange}
          trackColor={{ true: colors.primary, false: colors.border }}
        />
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const { engine, settings, today, dispatch, updateSettings, updatePrefs } = useEngine();
  const [permissionDenied, setPermissionDenied] = useState(false);
  const excusedToday = isExcused(engine, today);
  const prefs = engine.prefs;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Card>
        <Title>الورد اليومي</Title>
        <Muted>عدد الآيات التي تقرؤها كل يوم.</Muted>
        <View style={styles.chips}>
          {GOAL_CHOICES.map((n) => (
            <Chip
              key={n}
              label={toArabicDigits(n)}
              active={engine.goal?.amount === n}
              onPress={() => dispatch({ type: "goal_set", goal: { unit: "ayah", amount: n } })}
            />
          ))}
        </View>
      </Card>

      <Card>
        <Title>العذر</Title>
        <Muted>
          في السفر أو المرض أو أي ظرف، فعّل العذر فلا تُحسب الأيام عليك. لا نسأل عن السبب.
        </Muted>
        <Button
          label={excusedToday ? "إنهاء العذر" : "بدء العذر من اليوم"}
          variant={excusedToday ? "primary" : "secondary"}
          onPress={() => dispatch({ type: "excuse_toggled", active: !excusedToday })}
        />
      </Card>

      <Card>
        <Title>التذكير</Title>
        <Toggle
          label="تذكير يومي واحد"
          hint="لا يصلك إذا أتممت وردك، ويصبح أسبوعيًا إذا لم تفتحه عدة أيام."
          value={prefs.remindersEnabled}
          onChange={async (v) => {
            if (v) {
              const ok = await requestReminderPermission();
              setPermissionDenied(!ok);
            }
            updatePrefs({ remindersEnabled: v });
          }}
        />
        {permissionDenied ? <Muted>لم يُسمح بالإشعارات. يمكنك تفعيلها من إعدادات الجهاز.</Muted> : null}
        {prefs.remindersEnabled ? (
          <>
            <Muted>وقت التذكير</Muted>
            <View style={styles.chips}>
              {REMINDER_HOURS.map((h) => (
                <Chip
                  key={h}
                  label={hourLabel(h)}
                  active={settings.reminderHour === h}
                  onPress={() => updateSettings({ reminderHour: h })}
                />
              ))}
            </View>
          </>
        ) : null}
      </Card>

      <Card>
        <Title>بداية اليوم</Title>
        <Muted>إذا كنت تقرأ بعد منتصف الليل، اجعل يومك يبدأ عند الفجر تقريبًا.</Muted>
        <View style={styles.chips}>
          {DAY_START_HOURS.map((h) => (
            <Chip
              key={h}
              label={h === 0 ? "منتصف الليل" : hourLabel(h)}
              active={settings.dayStartHour === h}
              onPress={() => updateSettings({ dayStartHour: h })}
            />
          ))}
        </View>
      </Card>

      <Card>
        <Title>العرض</Title>
        <Toggle
          label="التحفيز (النور والأوسمة والمراحل)"
          hint="عند إيقافه يبقى تقدمك محفوظًا ويختفي كل ما سواه."
          value={prefs.gamificationEnabled}
          onChange={(v) => updatePrefs({ gamificationEnabled: v })}
        />
        <Toggle label="إظهار الأرقام" value={prefs.showNumbers} onChange={(v) => updatePrefs({ showNumbers: v })} />
        <Toggle label="إظهار الأوسمة" value={prefs.showBadges} onChange={(v) => updatePrefs({ showBadges: v })} />
      </Card>

      <Card>
        <Title>عن النص</Title>
        <Muted>
          نص المصحف بالرسم العثماني من موسوعة القرآن الكريم (quranenc.com) عبر حزمة quran-json، برخصة
          CC BY-SA 4.0.
        </Muted>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14, paddingBottom: 32 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  toggle: { flexDirection: "row", alignItems: "center", gap: 12 },
});
