export type BreathingSettings = {
  sessionMinutes: number;
  inhaleSeconds: number;
  holdAfterInhaleSeconds: number;
  exhaleSeconds: number;
  holdAfterExhaleSeconds: number;
};

export const DEFAULT_BREATHING_SETTINGS: BreathingSettings = {
  sessionMinutes: 5,
  inhaleSeconds: 4,
  holdAfterInhaleSeconds: 2,
  exhaleSeconds: 6,
  holdAfterExhaleSeconds: 3,
};

export const BREATHING_SETTING_LIMITS = {
  sessionMinutes: { min: 1, max: 60 },
  inhaleSeconds: { min: 1, max: 60 },
  holdAfterInhaleSeconds: { min: 0, max: 60 },
  exhaleSeconds: { min: 1, max: 60 },
  holdAfterExhaleSeconds: { min: 0, max: 60 },
} satisfies Record<keyof BreathingSettings, { min: number; max: number }>;

type BreathingPhase = {
  id: 'inhale' | 'hold-full' | 'exhale' | 'hold-empty';
  label: string;
  durationMs: number;
  fromFill: number;
  toFill: number;
  reducedMotionFill: number;
};

export type BreathingPlan = {
  durationMs: number;
  cycleMs: number;
  phases: BreathingPhase[];
};

export function parseBreathingSetting(key: keyof BreathingSettings, value: unknown) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  const parsed = typeof rawValue === 'string' && /^\d+$/.test(rawValue.trim())
    ? Number(rawValue)
    : rawValue;
  const { min, max } = BREATHING_SETTING_LIMITS[key];
  if (typeof parsed === 'number' && Number.isInteger(parsed) && parsed >= min && parsed <= max) {
    return parsed;
  }
}

export function parseBreathingSettings(params: Partial<Record<keyof BreathingSettings, unknown>>) {
  const settings = { ...DEFAULT_BREATHING_SETTINGS };
  for (const name of Object.keys(settings) as (keyof BreathingSettings)[]) {
    settings[name] = parseBreathingSetting(name, params[name]) ?? settings[name];
  }
  return settings;
}

export function createBreathingPlan(settings: BreathingSettings): BreathingPlan {
  const phases: BreathingPhase[] = [
    {
      id: 'inhale',
      label: 'Breathe in',
      durationMs: settings.inhaleSeconds * 1_000,
      fromFill: 0,
      toFill: 1,
      reducedMotionFill: 0.4,
    },
    {
      id: 'hold-full',
      label: 'Hold full',
      durationMs: settings.holdAfterInhaleSeconds * 1_000,
      fromFill: 1,
      toFill: 1,
      reducedMotionFill: 1,
    },
    {
      id: 'exhale',
      label: 'Breathe out',
      durationMs: settings.exhaleSeconds * 1_000,
      fromFill: 1,
      toFill: 0,
      reducedMotionFill: 0.6,
    },
    {
      id: 'hold-empty',
      label: 'Hold empty',
      durationMs: settings.holdAfterExhaleSeconds * 1_000,
      fromFill: 0,
      toFill: 0,
      reducedMotionFill: 0,
    },
  ];

  return {
    durationMs: settings.sessionMinutes * 60_000,
    cycleMs: phases.reduce((total, phase) => total + phase.durationMs, 0),
    phases: phases.filter((phase) => phase.durationMs > 0),
  };
}

export function getBreathPhase(plan: BreathingPlan, elapsedMs: number) {
  let elapsedInPhaseMs = Math.max(0, elapsedMs) % plan.cycleMs;

  for (const phase of plan.phases) {
    if (elapsedInPhaseMs < phase.durationMs) {
      return { phase, elapsedInPhaseMs };
    }
    elapsedInPhaseMs -= phase.durationMs;
  }

  return { phase: plan.phases[0], elapsedInPhaseMs: 0 };
}
