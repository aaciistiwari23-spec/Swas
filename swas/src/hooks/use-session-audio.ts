import { useCallback } from 'react';

import { type BreathingPlan, getBreathPhase } from '@/constants/breathing-session';

import { smoothRamp } from './session-audio-engine';
import { useAudioPlayback } from './use-practice-audio';

export type { AudioAsset } from './use-practice-audio';

const TARGET_VOLUME = 0.85;
const PHASE_EDGE_MS = 420;

function phaseGain(plan: BreathingPlan, elapsedMs: number) {
  const { phase, elapsedInPhaseMs } = getBreathPhase(plan, elapsedMs);
  if (phase.id !== 'inhale' && phase.id !== 'exhale') return 0;

  const phaseRemainingMs = phase.durationMs - elapsedInPhaseMs;
  const edgeMs = Math.min(PHASE_EDGE_MS, phase.durationMs / 3);
  const attack = smoothRamp(elapsedInPhaseMs / edgeMs);
  const release = smoothRamp(Math.min(phaseRemainingMs, plan.durationMs - elapsedMs) / edgeMs);
  const progress = elapsedInPhaseMs / phase.durationMs;
  const shape = phase.id === 'inhale' ? 0.55 + 0.45 * progress : 1 - 0.45 * progress;

  return TARGET_VOLUME * attack * release * shape;
}

type SessionAudioOptions = {
  runId: string;
  active: boolean;
  paused: boolean;
  getElapsedMs: () => number;
  plan: BreathingPlan;
  breathCueLevel: number;
  backgroundLevel: number;
};

export function useSessionAudio({
  runId,
  active,
  paused,
  getElapsedMs,
  plan,
  breathCueLevel,
  backgroundLevel,
}: SessionAudioOptions) {
  const getCueGain = useCallback(() => phaseGain(plan, getElapsedMs()), [getElapsedMs, plan]);
  const audio = useAudioPlayback({
    runId,
    active,
    paused,
    backgroundLevel,
    cueLevel: breathCueLevel,
    getCueGain,
  });

  return {
    breathCue: audio.cue,
    background: audio.background,
    selectBreathCue: audio.selectLoopCue,
    selectBackground: audio.selectBackground,
    pauseAudio: audio.pauseAudio,
    resumeAudio: audio.resumeAudio,
    stopAudio: audio.stopAudio,
    audioError: audio.audioError,
  };
}
