import { Stack, useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  AppState,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import BreathingCue from '@/components/breathing-cue';
import { BreathingSoundMixer } from '@/components/breathing-sound-mixer';
import MoodAtmosphere from '@/components/mood-atmosphere';
import {
  type BreathingPlan,
  type BreathingSettings,
  createBreathingPlan,
  getBreathPhase,
  parseBreathingSettings,
} from '@/constants/breathing-session';
import { getCueStyle, type CueStyleId } from '@/constants/cue-styles';
import { getMood, type Mood } from '@/constants/moods';
import { getPractice } from '@/constants/practices';
import { getBackgroundTrack, getBreathCue, type BackgroundTrackId, type BreathCueId } from '@/constants/sound-library';
import { SwasColors, SwasFonts } from '@/constants/swas-theme';
import { usePhaseHaptics } from '@/hooks/use-phase-haptics';
import { useSessionAudio } from '@/hooks/use-session-audio';
import { formatSessionCountdown, useSessionClock, useSessionReducedMotion } from '@/hooks/use-session-clock';
import { useSwas } from '@/state/swas-store';

const SECOND = 1_000;
const FRAME_SPACING_MS = 500;
const easeBreath = Easing.inOut(Easing.sin);

type SessionParams = Partial<Record<
  keyof BreathingSettings | 'mood' | 'practiceId' | 'cue' | 'routineName', string | string[]
>>;

function createCueFrames(plan: BreathingPlan) {
  const times = [0];
  const fills = [plan.phases[0].fromFill];
  let phaseStartMs = 0;

  // Sample each phase through its last frame so a hold stays exactly full or empty.
  for (const phase of plan.phases) {
    const segments = Math.ceil(phase.durationMs / FRAME_SPACING_MS);
    for (let segment = 1; segment <= segments; segment++) {
      const progress = segment / segments;
      times.push(phaseStartMs + phase.durationMs * progress);
      fills.push(phase.fromFill + (phase.toFill - phase.fromFill) * easeBreath(progress));
    }
    phaseStartMs += phase.durationMs;
  }

  return { times, fills };
}

export default function SessionRoute() {
  const params = useLocalSearchParams<SessionParams>();
  const practice = getPractice(params.practiceId);
  const breathingPractice = practice?.kind === 'breathing' ? practice : undefined;
  const settings = breathingPractice?.settings ?? parseBreathingSettings(params);
  const mood = getMood(breathingPractice?.mood ?? params.mood);
  const cue = getCueStyle(params.cue, mood.cueStyle);
  const rawRoutineName = Array.isArray(params.routineName) ? params.routineName[0] : params.routineName;
  const routineName = rawRoutineName?.trim().slice(0, 64);
  const practiceTitle = breathingPractice?.title || routineName;
  const title = practiceTitle || mood.name;

  return (
    <>
      <Stack.Screen options={{ title: `${title} · Swas` }} />
      <SessionScreen
        key={`${mood.id}:${cue}:${breathingPractice?.id ?? ''}:${title}:${JSON.stringify(settings)}`}
        cue={cue}
        historyTitle={practiceTitle || `${mood.name} breathing`}
        mood={mood}
        practiceId={breathingPractice?.id}
        settings={settings}
        title={title}
      />
    </>
  );
}

type SessionScreenProps = {
  cue: CueStyleId;
  historyTitle: string;
  mood: Mood;
  practiceId?: string;
  settings: BreathingSettings;
  title: string;
};

function SessionScreen({ cue, historyTitle, mood, practiceId, settings, title }: SessionScreenProps) {
  const router = useRouter();
  const focused = useIsFocused();
  const { width, height } = useWindowDimensions();
  const {
    recordSession,
    breathCueId,
    setBreathCueId,
    backgroundTrackId,
    setBackgroundTrackId,
    breathCueLevel,
    setBreathCueLevel,
    backgroundLevel,
    setBackgroundLevel,
    hapticsEnabled,
    setHapticsEnabled,
  } = useSwas();
  const [plan] = useState(() => createBreathingPlan(settings));
  const reduceMotion = useSessionReducedMotion();
  const [timeline] = useState(() => new Animated.Value(0));

  const onComplete = useCallback(({ id, completedAt }: { id: string; completedAt: string }) => {
    recordSession({
      id,
      completedAt,
      durationSeconds: plan.durationMs / SECOND,
      title: historyTitle,
      mood: mood.id,
      kind: 'breathing',
      practiceId,
    });
  }, [historyTitle, mood.id, plan.durationMs, practiceId, recordSession]);

  const getNextCueDelay = useCallback((elapsed: number) => {
    const { phase: currentPhase, elapsedInPhaseMs } = getBreathPhase(plan, elapsed);
    return currentPhase.durationMs - elapsedInPhaseMs;
  }, [plan]);
  const clock = useSessionClock({ durationMs: plan.durationMs, focused, getNextCueDelay, onComplete });
  const { runId, complete, elapsedMs, paused, getElapsedMs } = clock;
  const {
    breathCue, background, selectBreathCue, selectBackground, pauseAudio, resumeAudio, stopAudio, audioError,
  } = useSessionAudio({
    runId,
    active: focused && !complete,
    paused,
    getElapsedMs,
    plan,
    breathCueLevel,
    backgroundLevel,
  });
  const selectedBreathCue = getBreathCue(breathCueId);
  const selectedBackground = getBackgroundTrack(backgroundTrackId);
  const savedSoundsWaiting = breathCue !== selectedBreathCue.source || background !== selectedBackground.source;
  const { phase } = getBreathPhase(plan, elapsedMs);
  usePhaseHaptics(phase.id, hapticsEnabled, focused && !paused && !complete);
  const sessionPrompt = complete ? 'Session complete' : phase.label;
  const countdown = formatSessionCountdown(plan.durationMs, elapsedMs);
  const cueSize = Math.max(124, Math.min(width - 48, height * 0.43, 362));

  const accentBorder = { borderColor: mood.accent };

  const animatedLevel = useMemo(() => {
    const { times, fills } = createCueFrames(plan);
    return timeline.interpolate({
      inputRange: times,
      outputRange: fills,
      extrapolate: 'clamp',
    });
  }, [plan, timeline]);
  const level = complete ? 0 : reduceMotion ? phase.reducedMotionFill : animatedLevel;

  useEffect(() => {
    if (!focused || reduceMotion) {
      return;
    }

    let animation: Animated.CompositeAnimation | undefined;
    const syncCue = () => {
      animation?.stop();

      const elapsed = getElapsedMs();
      const cyclePosition = elapsed % plan.cycleMs;
      const duration = Math.min(plan.cycleMs - cyclePosition, plan.durationMs - elapsed);
      timeline.setValue(cyclePosition);
      if (!paused && !complete && duration > 0) {
        animation = Animated.timing(timeline, {
          toValue: cyclePosition + duration,
          duration: Math.ceil(duration),
          easing: Easing.linear,
          useNativeDriver: Platform.OS !== 'web',
          isInteraction: false,
        });
        animation.start(({ finished }) => {
          if (finished) syncCue();
        });
      }
    };

    syncCue();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        syncCue();
      } else {
        animation?.stop();
      }
    });

    return () => {
      animation?.stop();
      subscription.remove();
    };
  }, [complete, focused, getElapsedMs, paused, plan, reduceMotion, runId, timeline]);

  useEffect(() => {
    if (focused && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibilityWithOptions(paused ? 'Session paused' : sessionPrompt, { queue: true });
    }
  }, [focused, paused, sessionPrompt]);

  const endSession = () => {
    clock.pause();
    stopAudio();
    if (practiceId) router.dismissTo('/library');
    else router.dismissTo('/');
  };

  const restartSession = () => {
    stopAudio();
    clock.restart();
  };

  const togglePause = () => {
    if (paused) {
      if (clock.resume()) resumeAudio();
    } else {
      clock.pause();
      pauseAudio();
    }
  };

  const chooseBreathCue = (id: BreathCueId) => {
    setBreathCueId(id);
    selectBreathCue(getBreathCue(id).source);
  };

  const chooseBackground = (id: BackgroundTrackId) => {
    setBackgroundTrackId(id);
    selectBackground(getBackgroundTrack(id).source);
  };

  const playSelectedSounds = () => {
    selectBreathCue(selectedBreathCue.source);
    selectBackground(selectedBackground.source);
  };

  const turnBothOff = () => {
    stopAudio();
    setBreathCueId('none');
    setBackgroundTrackId('none');
  };

  return (
    <View style={[styles.screen, { backgroundColor: mood.backgroundColor }]}>
      <StatusBar style="light" />
      <MoodAtmosphere mood={mood} motionEnabled={focused && !reduceMotion && !paused && !complete} />

      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          bounces={false}
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.frame}>
            <Text accessibilityRole="header" style={styles.mood}>{title}</Text>

            <View style={styles.center}>
              <BreathingCue
                cue={cue}
                size={cueSize}
                level={level}
                stroke={mood.petalStroke}
                fill={mood.petalFill}
                background={mood.backgroundColor}
              />

              <Text accessibilityLiveRegion="polite" style={styles.prompt}>
                {sessionPrompt}
              </Text>
              {complete ? (
                <Text style={styles.reflection}>Take a moment to notice how you feel.</Text>
              ) : (
                <Text
                  accessibilityLabel={paused ? `Paused, ${countdown.label}` : countdown.label}
                  accessibilityRole="timer"
                  style={styles.timer}
                >
                  {paused ? `Paused · ${countdown.text}` : countdown.text}
                </Text>
              )}
            </View>

            {!complete && (
              <BreathingSoundMixer
                accent={mood.accent}
                breath={{
                  id: selectedBreathCue.id,
                  onSelect: chooseBreathCue,
                  volume: breathCueLevel,
                  onVolumeChange: setBreathCueLevel,
                }}
                background={{
                  id: selectedBackground.id,
                  onSelect: chooseBackground,
                  volume: backgroundLevel,
                  onVolumeChange: setBackgroundLevel,
                }}
                hapticsEnabled={hapticsEnabled}
                onChangeHaptics={setHapticsEnabled}
                onPlaySelected={!paused && savedSoundsWaiting ? playSelectedSounds : undefined}
                onTurnBothOff={turnBothOff}
                audioError={audioError}
              />
            )}
          </View>
        </ScrollView>
        <View style={styles.actionRow}>
          <Pressable
            accessibilityRole="button"
            onPress={complete ? restartSession : togglePause}
            style={({ pressed }) => [styles.control, accentBorder, pressed && styles.pressed]}
          >
            <Text style={styles.controlLabel}>{complete ? 'Begin again' : paused ? 'Resume' : 'Pause'}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={endSession}
            style={({ pressed }) => [styles.control, pressed && styles.pressed]}
          >
            <Text style={styles.controlLabel}>
              {complete ? (practiceId ? 'Back to library' : 'Back to moods') : 'End session'}
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scroll: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
  },
  frame: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 18,
    paddingBottom: 10,
  },
  mood: {
    color: SwasColors.cream,
    fontFamily: SwasFonts.display,
    fontSize: 42,
    textAlign: 'center',
  },
  center: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 5,
  },
  prompt: {
    color: SwasColors.cream,
    fontFamily: SwasFonts.display,
    fontSize: 51,
    textAlign: 'center',
    textShadowColor: 'rgba(24, 10, 37, 0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  timer: {
    color: SwasColors.cream,
    fontFamily: SwasFonts.body,
    fontSize: 23,
    fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(24, 10, 37, 0.85)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  reflection: {
    color: SwasColors.cream,
    fontFamily: SwasFonts.body,
    fontSize: 16,
    textAlign: 'center',
  },
  actionRow: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 560,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 24,
    paddingTop: 5,
    paddingBottom: 14,
  },
  control: {
    flex: 1,
    minWidth: 112,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 243, 249, 0.32)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(22, 17, 31, 0.84)',
  },
  controlLabel: {
    color: SwasColors.cream,
    fontFamily: SwasFonts.strong,
    fontSize: 15,
    textAlign: 'center',
  },
  pressed: {
    backgroundColor: '#3d3647',
  },
});
