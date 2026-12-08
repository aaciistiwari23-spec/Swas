import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, AppState } from 'react-native';

const SECOND_MS = 1_000;

type Run = {
  id: string;
  elapsedBeforeStart: number;
  startedAt: number | null;
  completed: boolean;
};

type ClockOptions = {
  durationMs: number;
  focused: boolean;
  getNextCueDelay: (elapsedMs: number) => number;
  onComplete: (completion: { id: string; completedAt: string }) => void;
};

function createRun(): Run {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    elapsedBeforeStart: 0,
    startedAt: performance.now(),
    completed: false,
  };
}

export function useSessionClock({ durationMs, focused, getNextCueDelay, onComplete }: ClockOptions) {
  const [firstRun] = useState(createRun);
  const run = useRef({ ...firstRun });
  const [clock, setClock] = useState({ id: firstRun.id, elapsedMs: 0, paused: false });

  const getElapsedMs = useCallback(() => {
    const { elapsedBeforeStart, startedAt } = run.current;
    const activeElapsed = startedAt === null ? 0 : Math.max(0, performance.now() - startedAt);
    return Math.min(durationMs, elapsedBeforeStart + activeElapsed);
  }, [durationMs]);

  const update = useCallback(() => {
    const current = run.current;
    const elapsedMs = getElapsedMs();
    if (elapsedMs === durationMs && !current.completed) {
      current.completed = true;
      current.startedAt = null;
      current.elapsedBeforeStart = durationMs;
      onComplete({ id: current.id, completedAt: new Date().toISOString() });
    }
    setClock({ id: current.id, elapsedMs, paused: !current.completed && current.startedAt === null });
    return elapsedMs;
  }, [durationMs, getElapsedMs, onComplete]);

  const pause = useCallback(() => {
    const current = run.current;
    if (current.startedAt === null) return;

    current.elapsedBeforeStart = getElapsedMs();
    current.startedAt = null;
    update();
  }, [getElapsedMs, update]);

  const resume = () => {
    const current = run.current;
    if (!focused || current.startedAt !== null || current.completed) return false;

    current.startedAt = performance.now();
    update();
    return true;
  };

  const restart = () => {
    run.current = createRun();
    setClock({ id: run.current.id, elapsedMs: 0, paused: false });
  };

  const complete = clock.elapsedMs >= durationMs;

  useEffect(() => {
    if (!focused || clock.paused || complete) return;

    let timeout: ReturnType<typeof setTimeout>;
    const tick = () => {
      const elapsedMs = update();
      const remaining = durationMs - elapsedMs;
      if (remaining <= 0 || run.current.startedAt === null) return;

      const nextSecond = remaining % SECOND_MS || SECOND_MS;
      const delay = Math.min(nextSecond, getNextCueDelay(elapsedMs), remaining);
      timeout = setTimeout(tick, Math.max(1, Math.ceil(delay)));
    };

    timeout = setTimeout(tick, 0);
    return () => clearTimeout(timeout);
  }, [clock.id, clock.paused, complete, durationMs, focused, getNextCueDelay, update]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') pause();
    });
    const timeout = !focused ? setTimeout(pause, 0) : undefined;

    return () => {
      clearTimeout(timeout);
      subscription.remove();
    };
  }, [focused, pause]);

  return {
    runId: clock.id,
    elapsedMs: clock.elapsedMs,
    paused: clock.paused,
    complete,
    getElapsedMs,
    pause,
    resume,
    restart,
  };
}

export function formatSessionCountdown(durationMs: number, elapsedMs: number) {
  const totalSeconds = Math.ceil((durationMs - elapsedMs) / SECOND_MS);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const minuteLabel = minutes > 0 ? `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ` : '';

  return {
    text: `${minutes}:${String(seconds).padStart(2, '0')}`,
    label: `${minuteLabel}${seconds} ${seconds === 1 ? 'second' : 'seconds'} remaining`,
  };
}

export function useSessionReducedMotion() {
  const [reduceMotion, setReduceMotion] = useState(true);

  useEffect(() => {
    let receivedChange = false;
    let mounted = true;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      receivedChange = true;
      setReduceMotion(enabled);
    });

    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted && !receivedChange) setReduceMotion(enabled);
    }).catch(() => {
      // Keep motion reduced if the preference cannot be read.
    });

    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, []);

  return reduceMotion;
}
