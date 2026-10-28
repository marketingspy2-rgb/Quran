import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AppState } from "react-native";
import {
  applyEvent,
  localDateFor,
  messageFor,
  setPrefs as setEnginePrefs,
  type EngineEvent,
  type Outcome,
  type Prefs,
} from "../engine/index.ts";
import { rescheduleReminder } from "./reminders.ts";
import {
  initialPersistedState,
  loadState,
  saveState,
  type AppSettings,
  type PersistedState,
} from "./storage.ts";

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
export type EventInput = DistributiveOmit<EngineEvent, "id" | "localDate"> & { localDate?: string };

interface EngineContextValue extends PersistedState {
  ready: boolean;
  today: string;
  dispatch: (event: EventInput) => Outcome[];
  updateSettings: (patch: Partial<AppSettings>) => void;
  updatePrefs: (patch: Partial<Prefs>) => void;
  /** رسائل لطيفة تنتظر العرض (نتائج المحرك). */
  notices: { id: string; text: string }[];
  dismissNotice: (id: string) => void;
}

const EngineContext = createContext<EngineContextValue | null>(null);

const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function EngineProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(initialPersistedState);
  const [ready, setReady] = useState(false);
  const [notices, setNotices] = useState<{ id: string; text: string }[]>([]);
  const [now, setNow] = useState(() => new Date());
  const stateRef = useRef(state);
  stateRef.current = state;

  const today = localDateFor(now, timeZone, state.settings.dayStartHour);

  // تحميل الحالة المحفوظة مرة واحدة.
  useEffect(() => {
    let alive = true;
    loadState().then((loaded) => {
      if (!alive) return;
      setState(loaded);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  // تحديث "اليوم" عند العودة للتطبيق وكل دقيقة.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") setNow(new Date());
    });
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (ready) saveState(state);
  }, [state, ready]);

  const commit = useCallback((next: PersistedState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const dispatch = useCallback(
    (input: EventInput): Outcome[] => {
      const current = stateRef.current;
      const event = { ...input, id: newId(), localDate: input.localDate ?? today } as EngineEvent;
      const result = applyEvent(current.engine, event);
      if (!result.applied) return [];
      commit({ ...current, engine: result.state });
      const texts = result.outcomes
        .map((o) => messageFor(o))
        .filter((t): t is string => !!t)
        .map((text) => ({ id: newId(), text }));
      if (texts.length) setNotices((n) => [...n, ...texts]);
      return result.outcomes;
    },
    [today, commit],
  );

  // تذكير فات وقته يُسجَّل كـ"أُرسل" حتى يتحول التذكير لأسبوعي إذا تُجوهل.
  useEffect(() => {
    if (!ready) return;
    const scheduled = state.settings.scheduledReminderFor;
    if (!scheduled || scheduled > today) return;
    const firedAt = new Date(`${scheduled}T00:00:00`);
    firedAt.setHours(state.settings.reminderHour);
    if (scheduled === today && new Date() < firedAt) return;
    const current = stateRef.current;
    const result = applyEvent(current.engine, {
      id: `reminder-${scheduled}`,
      type: "reminder_sent",
      localDate: scheduled,
    });
    commit({
      engine: result.state,
      settings: { ...current.settings, scheduledReminderFor: null },
    });
  }, [ready, today, now, state.settings.scheduledReminderFor, state.settings.reminderHour, commit]);

  // إعادة جدولة التذكير بعد أي تغيير يؤثر فيه.
  const reminderKey = [
    ready,
    today,
    state.settings.reminderHour,
    state.engine.prefs.remindersEnabled,
    state.engine.daily[today]?.goalMet ?? false,
    state.engine.remindersSinceActivity,
    state.engine.excuses.length,
  ].join("|");
  useEffect(() => {
    if (!ready) return;
    rescheduleReminder(stateRef.current.engine, today, stateRef.current.settings.reminderHour).then(
      (date) => {
        const current = stateRef.current;
        if (current.settings.scheduledReminderFor !== date) {
          commit({ ...current, settings: { ...current.settings, scheduledReminderFor: date } });
        }
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reminderKey]);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      const current = stateRef.current;
      commit({ ...current, settings: { ...current.settings, ...patch } });
    },
    [commit],
  );

  const updatePrefs = useCallback(
    (patch: Partial<Prefs>) => {
      const current = stateRef.current;
      commit({ ...current, engine: setEnginePrefs(current.engine, patch) });
    },
    [commit],
  );

  const dismissNotice = useCallback((id: string) => {
    setNotices((n) => n.filter((x) => x.id !== id));
  }, []);

  const value = useMemo<EngineContextValue>(
    () => ({
      ...state,
      ready,
      today,
      dispatch,
      updateSettings,
      updatePrefs,
      notices,
      dismissNotice,
    }),
    [state, ready, today, dispatch, updateSettings, updatePrefs, notices, dismissNotice],
  );

  return <EngineContext.Provider value={value}>{children}</EngineContext.Provider>;
}

export function useEngine(): EngineContextValue {
  const ctx = useContext(EngineContext);
  if (!ctx) throw new Error("useEngine must be used inside EngineProvider");
  return ctx;
}
