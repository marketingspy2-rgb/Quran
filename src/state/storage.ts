import AsyncStorage from "@react-native-async-storage/async-storage";
import { createInitialState, type EngineState } from "../engine/index.ts";

export interface AppSettings {
  /** ساعة التذكير (0-23) بتوقيت الجهاز. */
  reminderHour: number;
  /** بداية "اليوم" للورد، 0 = منتصف الليل. */
  dayStartHour: number;
  /** آخر موضع قراءة. */
  lastPosition: { surah: number; ayah: number } | null;
  /** تاريخ آخر تذكير جُدول، لتسجيله كـ"أُرسل" بعد مروره. */
  scheduledReminderFor: string | null;
  onboarded: boolean;
  /** يوم أُخفي فيه اقتراح تعديل الورد، حتى لا يتكرر في اليوم نفسه. */
  dismissedSuggestionDate: string | null;
}

export interface PersistedState {
  engine: EngineState;
  settings: AppSettings;
}

export const DEFAULT_SETTINGS: AppSettings = {
  reminderHour: 20,
  dayStartHour: 0,
  lastPosition: null,
  scheduledReminderFor: null,
  onboarded: false,
  dismissedSuggestionDate: null,
};

const KEY = "nakhil:state:v1";

export function initialPersistedState(): PersistedState {
  return { engine: createInitialState(), settings: { ...DEFAULT_SETTINGS } };
}

export async function loadState(): Promise<PersistedState> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return initialPersistedState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const fresh = initialPersistedState();
    if (!parsed.engine || parsed.engine.version !== 1) return fresh;
    return {
      engine: { ...fresh.engine, ...parsed.engine, prefs: { ...fresh.engine.prefs, ...parsed.engine.prefs } },
      settings: { ...fresh.settings, ...parsed.settings },
    };
  } catch {
    return initialPersistedState();
  }
}

export async function saveState(state: PersistedState): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // الحفظ يُعاد في التغيير التالي؛ لا نزعج المستخدم برسالة خطأ.
  }
}
