import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';

import {
  DEFAULT_BREATHING_SETTINGS,
  parseBreathingSettings,
  type BreathingSettings,
} from '@/constants/breathing-session';
import { isCueStyle, type CueStyleId } from '@/constants/cue-styles';
import { getMood, isMoodId, type MoodId } from '@/constants/moods';
import { getBackgroundTrack, getBreathCue, type BackgroundTrackId, type BreathCueId } from '@/constants/sound-library';

export type CompletedSession = {
  id: string;
  completedAt: string;
  durationSeconds: number;
  title: string;
  mood: MoodId;
  kind: 'breathing' | 'mindfulness';
  practiceId?: string;
};

export type SavedRoutine = {
  id: string;
  name: string;
  moodId: MoodId;
  sessionSettings: BreathingSettings;
  cueStyle: CueStyleId | null;
};

type SwasData = {
  favorites: string[];
  sessions: CompletedSession[];
  sessionSettings: BreathingSettings;
  moodId: MoodId;
  cueStyle: CueStyleId | null;
  breathCueId: BreathCueId;
  backgroundTrackId: BackgroundTrackId;
  breathCueLevel: number;
  backgroundLevel: number;
  hapticsEnabled: boolean;
  routines: SavedRoutine[];
};

type SwasStore = SwasData & {
  ready: boolean;
  storageIssue: boolean;
  toggleFavorite: (id: string) => void;
  recordSession: (session: CompletedSession) => void;
  clearSessionHistory: () => void;
  setSessionSettings: (settings: BreathingSettings) => void;
  setMoodId: (moodId: MoodId) => void;
  setCueStyle: (cueStyle: CueStyleId | null) => void;
  setBreathCueId: (id: BreathCueId) => void;
  setBackgroundTrackId: (id: BackgroundTrackId) => void;
  setBreathCueLevel: (level: number) => void;
  setBackgroundLevel: (level: number) => void;
  setHapticsEnabled: (hapticsEnabled: boolean) => void;
  saveRoutine: (routine: Omit<SavedRoutine, 'id'>) => void;
  removeRoutine: (id: string) => void;
};

type Update = (data: SwasData) => SwasData;

const STORAGE_KEY = 'swas.local.v1';
const initialData: SwasData = {
  favorites: [],
  sessions: [],
  sessionSettings: DEFAULT_BREATHING_SETTINGS,
  moodId: 'unwind',
  cueStyle: null,
  breathCueId: 'none',
  backgroundTrackId: 'none',
  breathCueLevel: 0.8,
  backgroundLevel: 0.35,
  hapticsEnabled: false,
  routines: [],
};

const SwasContext = createContext<SwasStore | null>(null);

function isCompletedSession(value: unknown): value is CompletedSession {
  if (!value || typeof value !== 'object') return false;
  const session = value as Partial<CompletedSession>;

  return (
    typeof session.id === 'string' && session.id !== '' &&
    typeof session.completedAt === 'string' && Number.isFinite(Date.parse(session.completedAt)) &&
    typeof session.durationSeconds === 'number' &&
    Number.isFinite(session.durationSeconds) && session.durationSeconds > 0 &&
    typeof session.title === 'string' && session.title !== '' &&
    isMoodId(session.mood) &&
    (session.kind === 'breathing' || session.kind === 'mindfulness') &&
    (session.practiceId === undefined || typeof session.practiceId === 'string')
  );
}

function normalizeSoundLevel(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.round(Math.min(1, Math.max(0, value)) * 100) / 100
    : fallback;
}

function normalizeRoutineName(name: string) {
  return name.trim().slice(0, 40).trimEnd();
}

function readRoutines(value: unknown): SavedRoutine[] {
  if (!Array.isArray(value)) return [];
  const routines = new Map<string, SavedRoutine>();
  for (const item of value as unknown[]) {
    if (!item || typeof item !== 'object') continue;
    const routine = item as Partial<SavedRoutine>;
    if (!routine.id || typeof routine.id !== 'string' || routines.has(routine.id) ||
        typeof routine.name !== 'string' || !isMoodId(routine.moodId)) continue;
    const name = normalizeRoutineName(routine.name);
    if (!name) continue;
    routines.set(routine.id, {
      id: routine.id,
      name,
      moodId: routine.moodId,
      sessionSettings: parseBreathingSettings(routine.sessionSettings ?? {}),
      cueStyle: isCueStyle(routine.cueStyle) ? routine.cueStyle : null,
    });
  }
  return [...routines.values()];
}

function readData(stored: string | null): SwasData {
  if (!stored) return initialData;
  const data = JSON.parse(stored) as (Partial<SwasData> & { soundLevel?: unknown }) | null;
  if (!data || typeof data !== 'object') return initialData;

  const sessions = Array.isArray(data.sessions) ? data.sessions.filter(isCompletedSession) : [];
  const sessionsById = new Map(sessions.map((session) => [session.id, session]));

  return {
    favorites: Array.isArray(data.favorites)
      ? [...new Set(data.favorites.filter((id) => typeof id === 'string'))]
      : [],
    sessions: [...sessionsById.values()].sort(
      (first, second) => Date.parse(second.completedAt) - Date.parse(first.completedAt),
    ),
    sessionSettings: parseBreathingSettings(data.sessionSettings ?? {}),
    moodId: getMood(data.moodId).id,
    cueStyle: isCueStyle(data.cueStyle) ? data.cueStyle : null,
    breathCueId: getBreathCue(data.breathCueId).id,
    backgroundTrackId: getBackgroundTrack(data.backgroundTrackId).id,
    breathCueLevel: normalizeSoundLevel(data.breathCueLevel ?? data.soundLevel, initialData.breathCueLevel),
    backgroundLevel: normalizeSoundLevel(data.backgroundLevel, initialData.backgroundLevel),
    hapticsEnabled: data.hapticsEnabled === true,
    routines: readRoutines(data.routines),
  };
}

export function SwasStoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(initialData);
  const [ready, setReady] = useState(false);
  const [storageIssue, setStorageIssue] = useState(false);
  const hydrated = useRef(false);
  const mayWrite = useRef(true);
  const pendingUpdates = useRef<Update[]>([]);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  const update = useCallback((apply: Update) => {
    if (!hydrated.current) pendingUpdates.current.push(apply);
    setData(apply);
  }, []);

  useEffect(() => {
    let active = true;
    const hydrate = (stored: SwasData, unavailable: boolean) => {
      if (!active) return;
      hydrated.current = true;
      mayWrite.current = !unavailable;
      setData(pendingUpdates.current.reduce((state, apply) => apply(state), stored));
      pendingUpdates.current = [];
      setStorageIssue(unavailable);
      setReady(true);
    };

    void AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => hydrate(readData(stored), false))
      .catch(() => hydrate(initialData, true));

    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!ready || !mayWrite.current) return;
    const payload = JSON.stringify(data);
    // Serialize writes so a slow older update cannot overwrite a more recent one.
    saveQueue.current = saveQueue.current
      .then(() => AsyncStorage.setItem(STORAGE_KEY, payload))
      .then(() => setStorageIssue(false), () => setStorageIssue(true));
  }, [data, ready]);

  const toggleFavorite = useCallback((id: string) => {
    update((current) => ({
      ...current,
      favorites: current.favorites.includes(id)
        ? current.favorites.filter((saved) => saved !== id)
        : [...current.favorites, id],
    }));
  }, [update]);

  const recordSession = useCallback((session: CompletedSession) => {
    update((current) => (
      current.sessions.some(({ id }) => id === session.id)
        ? current
        : { ...current, sessions: [session, ...current.sessions] }
    ));
  }, [update]);

  const clearSessionHistory = useCallback(() => {
    update((current) => ({ ...current, sessions: [] }));
  }, [update]);

  const setSessionSettings = useCallback((sessionSettings: BreathingSettings) => {
    update((current) => ({ ...current, sessionSettings }));
  }, [update]);

  const setMoodId = useCallback((moodId: MoodId) => {
    update((current) => current.moodId === moodId ? current : { ...current, moodId });
  }, [update]);

  const setCueStyle = useCallback((cueStyle: CueStyleId | null) => {
    update((current) => current.cueStyle === cueStyle ? current : { ...current, cueStyle });
  }, [update]);

  const setBreathCueId = useCallback((breathCueId: BreathCueId) => {
    update((current) => current.breathCueId === breathCueId ? current : { ...current, breathCueId });
  }, [update]);

  const setBackgroundTrackId = useCallback((backgroundTrackId: BackgroundTrackId) => {
    update((current) => current.backgroundTrackId === backgroundTrackId ? current : { ...current, backgroundTrackId });
  }, [update]);

  const setBreathCueLevel = useCallback((value: number) => {
    const breathCueLevel = normalizeSoundLevel(value, initialData.breathCueLevel);
    update((current) => current.breathCueLevel === breathCueLevel ? current : { ...current, breathCueLevel });
  }, [update]);

  const setBackgroundLevel = useCallback((value: number) => {
    const backgroundLevel = normalizeSoundLevel(value, initialData.backgroundLevel);
    update((current) => current.backgroundLevel === backgroundLevel ? current : { ...current, backgroundLevel });
  }, [update]);

  const setHapticsEnabled = useCallback((hapticsEnabled: boolean) => {
    update((current) => current.hapticsEnabled === hapticsEnabled ? current : { ...current, hapticsEnabled });
  }, [update]);

  const saveRoutine = useCallback((settings: Omit<SavedRoutine, 'id'>) => {
    const name = normalizeRoutineName(settings.name);
    if (name.length === 0) return;
    const routine = { ...settings, name, id: `${Date.now()}-${Math.random().toString(36).slice(2)}` };
    update((current) => ({ ...current, routines: [routine, ...current.routines] }));
  }, [update]);

  const removeRoutine = useCallback((id: string) => {
    update((current) => ({ ...current, routines: current.routines.filter((routine) => routine.id !== id) }));
  }, [update]);

  return (
    <SwasContext.Provider value={{
      ...data,
      ready,
      storageIssue,
      toggleFavorite,
      recordSession,
      clearSessionHistory,
      setSessionSettings,
      setMoodId,
      setCueStyle,
      setBreathCueId,
      setBackgroundTrackId,
      setBreathCueLevel,
      setBackgroundLevel,
      setHapticsEnabled,
      saveRoutine,
      removeRoutine,
    }}>
      {children}
    </SwasContext.Provider>
  );
}

export function useSwas() {
  const store = useContext(SwasContext);
  if (!store) throw new Error('Swas storage must be used within SwasStoreProvider.');
  return store;
}
