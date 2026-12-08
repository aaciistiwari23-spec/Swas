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

import MoodAtmosphere from '@/components/mood-atmosphere';
import {
  type BreathingPlan,
  type BreathingSettings,
  createBreathingPlan,
  getBreathPhase,
  parseBreathingSettings,
} from '@/constants/breathing-session';
import { getMood, type Mood } from '@/constants/moods';
import { getPractice } from '@/constants/practices';
import { SwasColors, SwasFonts } from '@/constants/swas-theme';
import { type SoundChoice, useSessionAudio } from '@/hooks/use-session-audio';
import { formatSessionCountdown, useSessionClock, useSessionReducedMotion } from '@/hooks/use-session-clock';
import { useSwas } from '@/state/swas-store';

const SECOND = 1_000;
const RESTING_SCALE = 0.82;
const PETAL_ANGLES = [0, 60, 120, 180, 240, 300];
const SOUNDS: { value: SoundChoice; label: string }[] = [
  { value: 'breath', label: 'Breath' },
  { value: 'nature', label: 'Nature' },
  { value: 'bowl', label: 'Singing bowl' },
  { value: 'flute', label: 'Flute' },
];
const FRAME_SPACING_MS = 500;
const easeBreath = Easing.inOut(Easing.sin);

type SessionParams = Partial<Record<keyof BreathingSettings | 'mood' | 'practiceId', string | string[]>>;

function createFlowerFrames(plan: BreathingPlan) {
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
  const title = breathingPractice?.title ?? mood.name;

  return (
    <>
      <Stack.Screen options={{ title: `${title} · Swas` }} />
      <SessionScreen
        key={`${mood.id}:${breathingPractice?.id ?? ''}:${JSON.stringify(settings)}`}
        mood={mood}
        practiceId={breathingPractice?.id}
        settings={settings}
        title={title}
      />
    </>
  );
}

type SessionScreenProps = {
  mood: Mood;
  practiceId?: string;
  settings: BreathingSettings;
  title: string;
};

function SessionScreen({ mood, practiceId, settings, title }: SessionScreenProps) {
  const router = useRouter();
  const focused = useIsFocused();
  const { width, height } = useWindowDimensions();
  const { recordSession } = useSwas();
  const [plan] = useState(() => createBreathingPlan(settings));
  const reduceMotion = useSessionReducedMotion();
  const [timeline] = useState(() => new Animated.Value(0));

  const onComplete = useCallback(({ id, completedAt }: { id: string; completedAt: string }) => {
    recordSession({
      id,
      completedAt,
      durationSeconds: plan.durationMs / SECOND,
      title: practiceId ? title : `${mood.name} breathing`,
      mood: mood.id,
      kind: 'breathing',
      practiceId,
    });
  }, [mood.id, mood.name, plan.durationMs, practiceId, recordSession, title]);

  const getNextCueDelay = useCallback((elapsed: number) => {
    const { phase: currentPhase, elapsedInPhaseMs } = getBreathPhase(plan, elapsed);
    return currentPhase.durationMs - elapsedInPhaseMs;
  }, [plan]);
  const clock = useSessionClock({ durationMs: plan.durationMs, focused, getNextCueDelay, onComplete });
  const { runId, complete, elapsedMs, paused, getElapsedMs } = clock;
  const { sound, selectSound, pauseSound, resumeSound, stopSound, soundError } = useSessionAudio({
    runId,
    active: focused && !complete,
    paused,
    getElapsedMs,
    plan,
  });
  const { phase } = getBreathPhase(plan, elapsedMs);
  const sessionPrompt = complete ? 'Session complete' : phase.label;
  const countdown = formatSessionCountdown(plan.durationMs, elapsedMs);
  const flowerSize = Math.max(124, Math.min(width - 48, height * 0.43, 362));
  const petalHeight = flowerSize * 0.53;
  const stillFlower = complete || reduceMotion;
  const stillFill = complete ? 0 : phase.reducedMotionFill;

  const accentBorder = { borderColor: mood.accent };
  const petalBorder = { borderColor: mood.petalStroke };

  const flowerFill = useMemo(() => {
    const { times, fills } = createFlowerFrames(plan);
    return timeline.interpolate({
      inputRange: times,
      outputRange: fills,
      extrapolate: 'clamp',
    });
  }, [plan, timeline]);
  const flowerScale = useMemo(
    () => flowerFill.interpolate({ inputRange: [0, 1], outputRange: [RESTING_SCALE, 1] }),
    [flowerFill],
  );
  const petalTranslation = useMemo(
    () => flowerFill.interpolate({ inputRange: [0, 1], outputRange: [petalHeight, 0] }),
    [flowerFill, petalHeight],
  );

  useEffect(() => {
    if (!focused || reduceMotion) {
      return;
    }

    let animation: Animated.CompositeAnimation | undefined;
    const syncFlower = () => {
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
          if (finished) syncFlower();
        });
      }
    };

    syncFlower();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        syncFlower();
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
    stopSound();
    if (practiceId) router.dismissTo('/library');
    else router.dismissTo('/');
  };

  const restartSession = () => {
    stopSound();
    clock.restart();
  };

  const togglePause = () => {
    if (paused) {
      if (clock.resume()) resumeSound();
    } else {
      clock.pause();
      pauseSound();
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: mood.backgroundColor }]}>
      <StatusBar style="light" />
      <MoodAtmosphere mood={mood} motionEnabled={focused && !reduceMotion && !paused && !complete} />

      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          bounces={false}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.frame}>
            <Text accessibilityRole="header" style={styles.mood}>{title}</Text>

            <View style={styles.center}>
              <Animated.View
                accessible={false}
                testID="breath-flower"
                style={[
                  styles.flower,
                  { width: flowerSize, height: flowerSize },
                  { transform: [{ scale: stillFlower ? RESTING_SCALE : flowerScale }] },
                ]}
              >
                <View style={[styles.outerRing, petalBorder]} />
                {PETAL_ANGLES.map((angle) => (
                  <View
                    key={angle}
                    style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${angle}deg` }] }]}
                  >
                    <View style={[styles.petal, petalBorder, { height: petalHeight }]}>
                      <Animated.View
                        testID={`breath-fill-${angle}`}
                        style={[
                          StyleSheet.absoluteFill,
                          {
                            backgroundColor: mood.petalFill,
                            transform: [{
                              translateY: stillFlower
                                ? petalHeight * (1 - stillFill)
                                : petalTranslation,
                            }],
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))}
                <View
                  style={[styles.flowerCenter, petalBorder, { backgroundColor: mood.backgroundColor }]}
                />
              </Animated.View>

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

            {soundError && !complete ? (
              <Text accessibilityLiveRegion="polite" style={styles.soundError}>
                {soundError}
              </Text>
            ) : null}

            <View style={styles.controls}>
              {!complete ? (
                <View style={styles.soundscapePicker}>
                  <View style={styles.soundHeadingRow}>
                    <Text style={styles.audioHeading}>Session sound</Text>
                    {sound !== null ? (
                      <Pressable
                        accessibilityRole="button"
                        onPress={stopSound}
                        style={({ pressed }) => [styles.mute, pressed && styles.pressed]}
                      >
                        <Text style={[styles.controlLabel, { color: mood.accent }]}>Mute</Text>
                      </Pressable>
                    ) : null}
                  </View>
                  <View
                    accessibilityLabel="Session sound"
                    accessibilityRole="radiogroup"
                    style={styles.soundscapes}
                  >
                    {SOUNDS.map(({ value, label }) => (
                      <Pressable
                        key={value}
                        accessibilityLabel={label}
                        accessibilityRole="radio"
                        aria-checked={sound === value}
                        onPress={() => selectSound(value)}
                        style={({ pressed }) => [
                          styles.soundscape,
                          sound === value && [styles.selected, accentBorder],
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text style={styles.soundscapeLabel}>{label}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}

              <View style={styles.actionRow}>
                {complete ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={restartSession}
                    style={({ pressed }) => [styles.control, accentBorder, pressed && styles.pressed]}
                  >
                    <Text style={styles.controlLabel}>Begin again</Text>
                  </Pressable>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    onPress={togglePause}
                    style={({ pressed }) => [styles.control, accentBorder, pressed && styles.pressed]}
                  >
                    <Text style={styles.controlLabel}>{paused ? 'Resume' : 'Pause'}</Text>
                  </Pressable>
                )}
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
            </View>
          </View>
        </ScrollView>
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
    paddingBottom: 18,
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
  flower: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRing: {
    position: 'absolute',
    width: '98%',
    height: '98%',
    borderRadius: '50%',
    borderWidth: 1,
    opacity: 0.42,
  },
  petal: {
    position: 'absolute',
    top: '3%',
    left: '32%',
    width: '36%',
    overflow: 'hidden',
    borderWidth: 1.3,
    borderRadius: '50%',
    backgroundColor: 'rgba(30, 21, 40, 0.17)',
  },
  flowerCenter: {
    width: '8%',
    height: '8%',
    borderRadius: '50%',
    borderWidth: 1,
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
  soundError: {
    color: SwasColors.cream,
    fontFamily: SwasFonts.body,
    textAlign: 'center',
    paddingBottom: 8,
  },
  controls: {
    gap: 10,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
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
  soundscapePicker: {
    paddingHorizontal: 8,
    paddingBottom: 6,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 243, 249, 0.28)',
    backgroundColor: 'rgba(22, 17, 31, 0.84)',
  },
  soundHeadingRow: {
    minHeight: 44,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  audioHeading: {
    color: SwasColors.cream,
    fontFamily: SwasFonts.strong,
    fontSize: 14,
    marginLeft: 6,
  },
  mute: {
    minHeight: 44,
    minWidth: 56,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 18,
  },
  soundscapes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 3,
  },
  soundscape: {
    flexGrow: 1,
    flexBasis: '22%',
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  soundscapeLabel: {
    color: SwasColors.cream,
    fontFamily: SwasFonts.body,
    fontSize: 14,
    textAlign: 'center',
  },
  selected: {
    backgroundColor: '#4a4056',
  },
  pressed: {
    backgroundColor: '#3d3647',
  },
});
