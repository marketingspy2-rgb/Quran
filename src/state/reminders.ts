import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { addDays, planReminder, type EngineState } from "../engine/index.ts";

const supported = Platform.OS !== "web";

if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function requestReminderPermission(): Promise<boolean> {
  if (!supported) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/**
 * يجدول تذكيرًا واحدًا فقط: اليوم إن لم يُتم الورد ولم يمر وقت التذكير، وإلا غدًا.
 * يُستدعى عند كل تغيير في الحالة، فإذا أتم المستخدم ورده أُلغي تذكير اليوم.
 * يرجع تاريخ اليوم الذي جُدول له التذكير، أو null.
 */
export async function rescheduleReminder(
  engine: EngineState,
  today: string,
  reminderHour: number,
  now: Date = new Date(),
): Promise<string | null> {
  if (!supported) return null;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!engine.prefs.remindersEnabled) return null;
    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) return null;

    for (const offset of [0, 1]) {
      const date = addDays(today, offset);
      const plan = planReminder(engine, date);
      if (!plan.send) continue;
      const fireAt = new Date(now);
      fireAt.setDate(fireAt.getDate() + offset);
      fireAt.setHours(reminderHour, 0, 0, 0);
      if (fireAt <= now) continue;
      await Notifications.scheduleNotificationAsync({
        content: { title: "وردك اليومي", body: plan.text ?? "" },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fireAt },
      });
      return date;
    }
  } catch {
    // التذكير ميزة مساعدة؛ فشله لا يوقف التطبيق.
  }
  return null;
}
