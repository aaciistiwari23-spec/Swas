import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';

import {
  DEFAULT_BREATHING_SETTINGS,
  parseBreathingSettings,
  type BreathingSettings,
} from '@/constants/breathing-session';
import { getMood, type MoodId } from '@/constants/moods';

export type CompletedSession = {
  id: string;
  completedAt: string;
  durationSeconds: number;
  title: string;
  mood: MoodId;
  kind: 'breathing' | 'mindfulness';
  practiceId?: string;
};

type SwasData = {
  favorites: string[];
  sessions: CompletedSession[];
  sessionSettings: BreathingSettings;
  moodId: MoodId;
};

type SwasStore = SwasData & {
  ready: boolean;
  storageIssue: boolean;
  toggleFavorite: (id: string) => void;
  recordSession: (session: CompletedSession) => void;
  clearSessionHistory: () => void;
  setSessionSettings: (settings: BreathingSettings) => void;
  setMoodId: (moodId: MoodId) => void;
};

type Update = (data: SwasData) => SwasData;

const STORAGE_KEY = 'swas.local.v1';
const initialData: SwasData = {
  favorites: [],
  sessions: [],
  sessionSettings: DEFAULT_BREATHING_SETTINGS,
  moodId: 'unwind',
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
    ['unwind', 'reset', 'focus'].some((mood) => mood === session.mood) &&
    (session.kind === 'breathing' || session.kind === 'mindfulness') &&
    (session.practiceId === undefined || typeof session.practiceId === 'string')
  );
}

function readData(stored: string | null): SwasData {
  if (!stored) return initialData;
  const data = JSON.parse(stored) as Partial<SwasData> | null;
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
