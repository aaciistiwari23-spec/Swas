import { Asset } from 'expo-asset';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { type BreathingPlan, getBreathPhase } from '@/constants/breathing-session';

export type SoundChoice = 'breath' | 'nature' | 'bowl' | 'flute';

const TRACKS = {
  breath: require('@/assets/moods/breath-air.wav'),
  nature: require('@/assets/moods/nature-birds.wav'),
  bowl: require('@/assets/moods/singing-bowl.wav'),
  flute: require('@/assets/moods/flute.wav'),
} satisfies Record<SoundChoice, number>;

const TARGET_VOLUME = 0.85;
const PHASE_EDGE_MS = 420;
const STARTUP_FADE_MS = 320;
const PLAYBACK_TIMEOUT_MS = 8000;
const GAIN_INTERVAL_MS = 32;

type Playback = {
  choice: SoundChoice;
  startupTimeout?: ReturnType<typeof setTimeout>;
  gainInterval?: ReturnType<typeof setInterval>;
  dispose?: () => void;
};

type UpdateGain = (gain: number) => void;
type StartEnvelope = (updateGain: UpdateGain) => void;

function smoothRamp(progress: number) {
  const value = Math.max(0, Math.min(1, progress));
  return value * value * (3 - 2 * value);
}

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

function startWebAudio(
  asset: number,
  playback: Playback,
  isCurrent: () => boolean,
  startEnvelope: StartEnvelope,
  reportError: () => void,
) {
  // Construct and resume inside the sound-button gesture, before loading the asset.
  const context = new AudioContext();
  const download = new AbortController();
  let source: AudioBufferSourceNode | undefined;

  playback.dispose = () => {
    download.abort();
    source?.stop();
    void context.close().catch(() => undefined);
  };

  const resumed = context.resume();
  const decoded = fetch(Asset.fromModule(asset).uri, { signal: download.signal }).then(async (response) => {
    if (!response.ok) throw new Error('Could not load the audio asset.');
    return context.decodeAudioData(await response.arrayBuffer());
  });

  void Promise.all([resumed, decoded]).then(([, buffer]) => {
    if (!isCurrent()) return;

    const gain = context.createGain();
    gain.gain.value = 0;
    gain.connect(context.destination);

    const player = context.createBufferSource();
    player.buffer = buffer;
    player.loop = true;
    player.connect(gain);
    player.start();
    source = player;

    // Web Audio gain also works where Safari ignores HTML media volume changes.
    startEnvelope((volume) => {
      const at = context.currentTime;
      gain.gain.cancelScheduledValues(at);
      if (volume === 0) gain.gain.setValueAtTime(0, at);
      else gain.gain.setTargetAtTime(volume, at, 0.012);
    });
  }).catch(reportError);
}

function startNativeAudio(
  asset: number,
  playback: Playback,
  isCurrent: () => boolean,
  startEnvelope: StartEnvelope,
  reportError: () => void,
) {
  const play = () => {
    if (!isCurrent()) return;

    try {
      const player = createAudioPlayer(asset, { updateInterval: 120 });
      playback.dispose = () => player.release();
      player.loop = true;
      player.volume = 0;

      const status = player.addListener('playbackStatusUpdate', ({ error, playing, isLoaded }) => {
        if (!isCurrent()) return;
        if (error) reportError();
        else if (playing && isLoaded) startEnvelope((volume) => { player.volume = volume; });
      });

      playback.dispose = () => {
        status.remove();
        player.pause();
        // A released player cannot be resumed by iOS after foregrounding.
        player.release();
      };
      player.play();
    } catch {
      reportError();
    }
  };

  if (Platform.OS === 'ios') {
    // Expo Go on iPhone needs an explicit playback session to bypass Silent mode.
    void setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).then(
      play,
      reportError,
    );
  } else {
    play();
  }
}

type SessionAudioOptions = {
  runId: string;
  active: boolean;
  paused: boolean;
  getElapsedMs: () => number;
  plan: BreathingPlan;
  soundLevel: number;
};

export function useSessionAudio({
  runId,
  active,
  paused,
  getElapsedMs,
  plan,
  soundLevel,
}: SessionAudioOptions) {
  const activePlayback = useRef<Playback | null>(null);
  const boundedLevel = Number.isFinite(soundLevel) ? Math.min(1, Math.max(0, soundLevel)) : 0;
  const liveSoundLevel = useRef(boundedLevel);
  const [sound, setSound] = useState<SoundChoice | null>(null);
  const [soundError, setSoundError] = useState<string | null>(null);
  const session = active ? runId : null;
  const [previousSession, setPreviousSession] = useState(session);

  if (previousSession !== session) {
    setPreviousSession(session);
    setSound(null);
    setSoundError(null);
  }

  const stopPlayback = useCallback(() => {
    const playback = activePlayback.current;
    if (!playback) return;

    activePlayback.current = null;
    clearTimeout(playback.startupTimeout);
    clearInterval(playback.gainInterval);
    playback.dispose?.();
  }, []);

  const stopSound = useCallback(() => {
    stopPlayback();
    setSound(null);
    setSoundError(null);
  }, [stopPlayback]);

  useEffect(() => {
    liveSoundLevel.current = boundedLevel;
  }, [boundedLevel]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') stopPlayback();
    });
    return () => subscription.remove();
  }, [stopPlayback]);

  useEffect(() => {
    if (paused) stopPlayback();
  }, [paused, stopPlayback]);

  useEffect(() => {
    if (session !== null) return stopPlayback;
  }, [session, stopPlayback]);

  const playSound = (choice: SoundChoice) => {
    if (!active || activePlayback.current?.choice === choice) return;

    stopPlayback();
    const playback: Playback = { choice };
    activePlayback.current = playback;
    setSound(choice);
    setSoundError(null);

    const isCurrent = () => activePlayback.current === playback;
    const reportError = () => {
      if (!isCurrent()) return;

      stopPlayback();
      setSound(null);
      setSoundError('Sound couldn’t start. Try again.');
    };

    const startEnvelope: StartEnvelope = (updateGain) => {
      if (!isCurrent() || playback.gainInterval !== undefined) return;

      clearTimeout(playback.startupTimeout);
      const readyAt = performance.now();
      let previousGain = -1;

      const tick = () => {
        if (!isCurrent()) return;
        const now = performance.now();
        const elapsed = getElapsedMs();
        if (elapsed >= plan.durationMs) {
          stopSound();
          return;
        }

        const fadeIn = smoothRamp((now - readyAt) / STARTUP_FADE_MS);
        const gain = phaseGain(plan, elapsed) * fadeIn * liveSoundLevel.current;
        if (gain !== previousGain) {
          updateGain(gain);
          previousGain = gain;
        }
      };

      playback.gainInterval = setInterval(tick, GAIN_INTERVAL_MS);
      tick();
    };

    playback.startupTimeout = setTimeout(reportError, PLAYBACK_TIMEOUT_MS);
    try {
      if (Platform.OS === 'web') {
        startWebAudio(TRACKS[choice], playback, isCurrent, startEnvelope, reportError);
      } else {
        startNativeAudio(TRACKS[choice], playback, isCurrent, startEnvelope, reportError);
      }
    } catch {
      reportError();
    }
  };

  const selectSound = (choice: SoundChoice) => {
    if (!active) return;
    if (paused) {
      stopPlayback();
      setSound(choice);
      setSoundError(null);
    } else {
      playSound(choice);
    }
  };

  const resumeSound = () => {
    if (sound !== null) playSound(sound);
  };

  return { sound, selectSound, pauseSound: stopPlayback, resumeSound, stopSound, soundError };
}
