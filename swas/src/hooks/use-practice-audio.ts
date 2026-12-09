import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { clampLevel, createSessionAudioEngine, type AudioAsset, type AudioChannel } from './session-audio-engine';

export type { AudioAsset } from './session-audio-engine';

type PracticeAudioOptions = {
  runId: string;
  active: boolean;
  paused: boolean;
  backgroundLevel: number;
  cueLevel?: number;
  getBackgroundGain?: () => number;
  getCueGain?: () => number;
};

const OFF: Record<AudioChannel, AudioAsset | null> = { background: null, cue: null };

export function useAudioPlayback({
  runId,
  active,
  paused,
  backgroundLevel,
  cueLevel = 1,
  getBackgroundGain,
  getCueGain,
}: PracticeAudioOptions) {
  const [selected, setSelected] = useState(OFF);
  const [audioError, setAudioError] = useState<string | null>(null);
  const gains = useRef({ backgroundLevel, cueLevel, getBackgroundGain, getCueGain });

  const [engine] = useState(() => createSessionAudioEngine((channel, failed) => {
    setSelected((current) => ({ ...current, [channel]: null }));
    if (failed) setAudioError(channel === 'background' ? 'Background sound couldn’t play.' : 'Audio cue couldn’t play.');
  }));

  const session = active ? runId : null;
  const [previousSession, setPreviousSession] = useState(session);

  if (previousSession !== session) {
    setPreviousSession(session);
    setSelected(OFF);
    setAudioError(null);
  }

  useEffect(() => {
    gains.current = { backgroundLevel, cueLevel, getBackgroundGain, getCueGain };
  }, [backgroundLevel, cueLevel, getBackgroundGain, getCueGain]);

  useEffect(() => {
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'inactive' || state === 'background') engine.pause();
    });

    return () => {
      appState.remove();
      engine.dispose();
    };
  }, [engine]);

  useEffect(() => {
    if (!active) engine.dispose();
    // Keep web audio unlocked when Start changes the run ID inside a gesture.
    return engine.stop;
  }, [active, engine, runId]);

  useEffect(() => {
    if (paused) engine.pause();
  }, [engine, paused]);

  const gainFor = useCallback((channel: AudioChannel) => {
    const levels = gains.current;
    return channel === 'background'
      ? clampLevel(levels.backgroundLevel) * clampLevel(levels.getBackgroundGain?.() ?? 1)
      : clampLevel(levels.cueLevel) * clampLevel(levels.getCueGain?.() ?? 1);
  }, []);

  const selectLoop = useCallback((channel: AudioChannel, source: AudioAsset | null) => {
    if (!active) return;

    setSelected((current) => current[channel] === source ? current : { ...current, [channel]: source });
    setAudioError(null);

    if (source === null) engine.stopChannel(channel);
    else engine.play(channel, source, true, 0, () => gainFor(channel), paused);
  }, [active, engine, gainFor, paused]);

  const selectBackground = useCallback(
    (source: AudioAsset | null) => selectLoop('background', source),
    [selectLoop],
  );
  const selectLoopCue = useCallback(
    (source: AudioAsset | null) => selectLoop('cue', source),
    [selectLoop],
  );

  const playCue = useCallback((source: AudioAsset, offsetMs = 0) => {
    if (!active || paused) return;

    setSelected((current) => ({ ...current, cue: source }));
    setAudioError(null);
    engine.play('cue', source, false, offsetMs, () => gainFor('cue'), false);
  }, [active, engine, gainFor, paused]);

  const stopCue = useCallback(() => {
    engine.stopChannel('cue');
    setSelected((current) => current.cue === null ? current : { ...current, cue: null });
  }, [engine]);

  const resumeAudio = useCallback(() => {
    if (active) engine.resume();
  }, [active, engine]);

  const stopAudio = useCallback(() => {
    engine.stop();
    setSelected(OFF);
    setAudioError(null);
  }, [engine]);

  return {
    background: selected.background,
    cue: selected.cue,
    unlockAudio: engine.unlock,
    selectBackground,
    selectLoopCue,
    playCue,
    pauseAudio: engine.pause,
    resumeAudio,
    stopCue,
    stopAudio,
    audioError,
  };
}

export function usePracticeAudio(options: PracticeAudioOptions) {
  return useAudioPlayback(options);
}
