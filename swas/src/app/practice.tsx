import { Image } from 'expo-image';
import { useKeepAwake } from 'expo-keep-awake';
import { Stack, useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  hasOpeningContent,
  MeditationSetup,
  openingTimeLimit,
  type MeditationPreview,
  type MeditationSettings,
} from '@/components/meditation-setup';
import MoodAtmosphere from '@/components/mood-atmosphere';
import { getMood } from '@/constants/moods';
import { getPractice, type Practice } from '@/constants/practices';
import { getBackgroundTrack, getEndingChime } from '@/constants/sound-library';
import { SwasColors, SwasFonts } from '@/constants/swas-theme';
import { smoothRamp } from '@/hooks/session-audio-engine';
import { usePracticeAudio } from '@/hooks/use-practice-audio';
import { formatSessionCountdown, useSessionClock, useSessionReducedMotion } from '@/hooks/use-session-clock';
import { useSwas } from '@/state/swas-store';

const meditationArt = require('@/assets/moods/meditation.jpg');
const BACKGROUND_PREVIEW_MS = 4_500;
const SOUND_FADE_MS = 1_500;

type Mindfulness = Extract<Practice, { kind: 'mindfulness' }>;

export default function PracticeRoute() {
  const { practiceId } = useLocalSearchParams<{ practiceId?: string | string[] }>();
  const practice = getPractice(practiceId);

  if (practice?.kind !== 'mindfulness') return <UnavailablePractice />;

  return (
    <>
      <Stack.Screen options={{ title: `${practice.title} · Swas` }} />
      <MindfulnessPractice key={practice.id} practice={practice} />
    </>
  );
}

function UnavailablePractice() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.unavailable}>
      <Text accessibilityRole="header" style={styles.stepTitle}>Practice unavailable</Text>
      <PracticeButton label="Back to library" onPress={() => router.dismissTo('/library')} primary />
    </SafeAreaView>
  );
}

function PracticeKeepAwake() {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  return null;
}

function MindfulnessPractice({ practice }: { practice: Mindfulness }) {
  const router = useRouter();
  const focused = useIsFocused();
  const reduceMotion = useSessionReducedMotion();
  const { recordSession } = useSwas();
  const mood = getMood(practice.mood);
  const [started, setStarted] = useState(false);
  const [settings, setSettings] = useState<MeditationSettings>(() => ({
    guidance: practice.quiet ? 'quiet' : practice.recording ? 'voice' : practice.steps.length ? 'read' : 'quiet',
    durationMinutes: practice.durationMinutes,
    background: 'none',
    soundTiming: 'throughout',
    openingSeconds: 60,
    endingChime: 'none',
    backgroundVolume: 0.45,
  }));
  const [preview, setPreview] = useState<MeditationPreview | null>(null);
  const previewTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const voicedRun = useRef<string | null>(null);
  const endedOpeningRun = useRef<string | null>(null);
  const completedChimeRun = useRef<string | null>(null);
  const backgroundRun = useRef<string | null>(null);
  const exited = useRef(false);
  const recordingDuration = settings.guidance === 'voice' ? practice.recording?.durationSeconds : undefined;
  const durationSeconds = recordingDuration ?? settings.durationMinutes * 60;
  const durationMs = durationSeconds * 1_000;
  const stepDuration = durationMs / Math.max(1, practice.steps.length);
  const openingOnly = settings.soundTiming === 'opening' && hasOpeningContent(settings);
  const openingMs = Math.min(settings.openingSeconds, openingTimeLimit(durationSeconds)) * 1_000;
  const background = getBackgroundTrack(settings.background);
  const endingChime = getEndingChime(settings.endingChime);

  const getNextCueDelay = useCallback((elapsedMs: number) => {
    const nextBoundary = (Math.floor(elapsedMs / stepDuration) + 1) * stepDuration;
    const nextStep = nextBoundary - elapsedMs;
    const nextQuiet = openingOnly && elapsedMs < openingMs ? openingMs - elapsedMs : Infinity;
    return Math.min(nextStep, nextQuiet);
  }, [openingMs, openingOnly, stepDuration]);

  const onComplete = useCallback(({ id, completedAt }: { id: string; completedAt: string }) => {
    if (!started || exited.current) return;

    recordSession({
      id,
      completedAt,
      durationSeconds,
      title: practice.title,
      mood: practice.mood,
      kind: 'mindfulness',
      practiceId: practice.id,
    });
  }, [durationSeconds, practice, recordSession, started]);

  const clock = useSessionClock({ durationMs, focused: focused && started, getNextCueDelay, onComplete });
  const { complete, getElapsedMs, paused, runId } = clock;
  const fadeBeforeQuiet = useCallback(() => {
    const untilCutoff = (openingOnly ? openingMs : durationMs) - getElapsedMs();
    return smoothRamp(untilCutoff / SOUND_FADE_MS);
  }, [durationMs, getElapsedMs, openingMs, openingOnly]);
  const {
    cue: playingCue, unlockAudio, selectBackground, playCue, pauseAudio, resumeAudio, stopCue, stopAudio, audioError,
  } = usePracticeAudio({
    runId: clock.runId,
    active: focused,
    paused: started && clock.paused,
    backgroundLevel: settings.backgroundVolume,
    cueLevel: preview === 'background' ? settings.backgroundVolume : 1,
    getBackgroundGain: started && !complete ? fadeBeforeQuiet : undefined,
    getCueGain: started && !complete && openingOnly ? fadeBeforeQuiet : undefined,
  });
  const activePreview = playingCue !== null ? preview : null;
  const quietPeriod = openingOnly && clock.elapsedMs >= openingMs;
  const stepIndex = Math.min(practice.steps.length - 1, Math.floor(clock.elapsedMs / stepDuration));
  const step = practice.steps[stepIndex];
  const reading = !quietPeriod && settings.guidance === 'read' && step;
  const narration = settings.guidance === 'voice' ? practice.recording?.source : undefined;
  const countdown = formatSessionCountdown(durationMs, clock.elapsedMs);
  const activeMode = quietPeriod ? 'Quiet period'
    : settings.guidance === 'voice' ? 'Voice guidance'
      : settings.guidance === 'quiet' && !practice.quiet ? 'Quiet meditation' : null;
  const announcement = complete
    ? 'Practice complete'
    : paused ? 'Practice paused'
      : quietPeriod ? 'Quiet period'
        : reading ? `${step.label}. ${step.cue}` : '';

  useEffect(() => {
    if (!started || !focused || complete || exited.current) return;

    if (quietPeriod) {
      if (endedOpeningRun.current === runId) return;
      endedOpeningRun.current = runId;
      selectBackground(null);
      stopCue();
    } else if (backgroundRun.current !== runId) {
      backgroundRun.current = runId;
      selectBackground(background.source);
    }
  }, [background.source, complete, focused, quietPeriod, runId, selectBackground, started, stopCue]);

  useEffect(() => {
    if (!started || !focused || complete || quietPeriod || paused || exited.current ||
      narration === undefined || voicedRun.current === runId) return;

    const elapsedMs = getElapsedMs();
    if (elapsedMs >= durationMs || (openingOnly && elapsedMs >= openingMs)) return;
    voicedRun.current = runId;
    playCue(narration, elapsedMs);
  }, [complete, durationMs, focused, getElapsedMs, narration, openingMs, openingOnly, paused, playCue, quietPeriod, runId, started]);

  useEffect(() => {
    if (!focused || !started || !complete || completedChimeRun.current === runId || exited.current) return;

    completedChimeRun.current = runId;
    selectBackground(null);
    stopCue();
    if (endingChime.source !== null) playCue(endingChime.source);
  }, [complete, endingChime.source, focused, playCue, runId, selectBackground, started, stopCue]);

  useEffect(() => () => clearTimeout(previewTimer.current), []);

  useEffect(() => {
    if (started && focused && announcement && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibilityWithOptions(announcement, { queue: true });
    }
  }, [announcement, focused, started]);

  const cancelPreview = () => {
    clearTimeout(previewTimer.current);
    stopCue();
    setPreview(null);
  };

  const changeSettings = (patch: Partial<MeditationSettings>) => {
    if (patch.background !== undefined || patch.endingChime !== undefined) cancelPreview();
    setSettings((current) => ({ ...current, ...patch }));
  };

  const previewSound = (choice: MeditationPreview) => {
    const source = choice === 'background' ? background.source : endingChime.source;
    if (source === null) return;

    cancelPreview();
    if (activePreview === choice) return;

    unlockAudio();
    setPreview(choice);
    playCue(source);
    if (choice === 'background') {
      previewTimer.current = setTimeout(cancelPreview, BACKGROUND_PREVIEW_MS);
    }
  };

  const begin = () => {
    exited.current = false;
    cancelPreview();
    if (background.source !== null || endingChime.source !== null || narration !== undefined) unlockAudio();
    clock.restart();
    setStarted(true);
  };

  const leave = () => {
    exited.current = true;
    clearTimeout(previewTimer.current);
    clock.pause();
    stopAudio();
    router.dismissTo('/library');
  };

  const togglePause = () => {
    if (paused) {
      if (clock.resume()) resumeAudio();
    } else {
      clock.pause();
      pauseAudio();
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: mood.backgroundColor }]}>
      <StatusBar style="light" />
      {Platform.OS !== 'web' && focused && started && !paused && !complete && <PracticeKeepAwake />}
      {practice.id === 'arrive-here' || practice.quiet ? (
        <View aria-hidden style={StyleSheet.absoluteFill}>
          <Image accessible={false} contentFit="cover" source={meditationArt} style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, styles.scrim]} />
        </View>
      ) : (
        <MoodAtmosphere mood={mood} motionEnabled={focused && started && !paused && !complete && !reduceMotion} />
      )}
      <SafeAreaView style={styles.screen}>
        <ScrollView
          bounces={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.frame, !started && styles.setupFrame]}>
            <Text accessibilityRole="header" style={styles.title}>{practice.title}</Text>

            {!started ? (
              <>
                <Text style={styles.description}>{practice.description}</Text>
                <MeditationSetup
                  accent={mood.accent}
                  durationSeconds={durationSeconds}
                  quietOnly={!!practice.quiet}
                  hasReading={practice.steps.length > 0}
                  narrator={practice.recording?.narrator}
                  settings={settings}
                  onChange={changeSettings}
                  preview={activePreview}
                  onPreview={previewSound}
                />
              </>
            ) : (
              <View style={styles.middle}>
                <View style={styles.guidance}>
                  {complete ? (
                    <View accessibilityLiveRegion="polite" style={styles.cue}>
                      <Text accessibilityRole="header" style={styles.stepTitle}>Practice complete</Text>
                      <Text style={styles.detail}>Find this practice in Progress.</Text>
                    </View>
                  ) : (
                    <>
                      {reading ? (
                        <>
                          <Text style={[styles.stepCount, { color: mood.accent }]}>
                            Step {stepIndex + 1} of {practice.steps.length}
                          </Text>
                          <View accessible={false} aria-hidden style={styles.progress}>
                            {practice.steps.map(({ label }, index) => (
                              <View
                                key={label}
                                style={[
                                  styles.segment,
                                  index <= stepIndex && { backgroundColor: mood.accent },
                                  index < stepIndex && styles.previousSegment,
                                ]}
                              />
                            ))}
                          </View>
                          <View accessibilityLiveRegion="polite" style={styles.cue}>
                            <Text accessibilityRole="header" style={styles.stepTitle}>{step.label}</Text>
                            <Text style={styles.detail}>{step.cue}</Text>
                          </View>
                        </>
                      ) : activeMode ? (
                        <Text accessibilityLiveRegion="polite" style={[styles.stepCount, { color: mood.accent }]}>
                          {activeMode}
                        </Text>
                      ) : null}
                      <Text
                        accessibilityRole="timer"
                        accessibilityLabel={paused ? `Paused, ${countdown.label}` : countdown.label}
                        style={[styles.timer, !reading && styles.largeTimer]}
                      >
                        {paused ? `Paused · ${countdown.text}` : countdown.text}
                      </Text>
                    </>
                  )}
                </View>
              </View>
            )}

            {!!audioError && <Text accessibilityLiveRegion="polite" style={styles.audioError}>{audioError}</Text>}

            {started && (
              <View style={styles.actions}>
                <PracticeButton
                  label={complete ? 'Begin again' : paused ? 'Resume' : 'Pause'}
                  onPress={complete ? begin : togglePause}
                  primary
                />
                <PracticeButton label={complete ? 'Back to library' : 'End practice'} onPress={leave} />
              </View>
            )}
          </View>
        </ScrollView>
        {!started && (
          <View style={styles.setupFooter}>
            <View style={[styles.actions, styles.setupActions]}>
              <PracticeButton label="Start meditation" onPress={begin} primary />
              <PracticeButton label="Back to library" onPress={leave} />
            </View>
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

function PracticeButton({ label, onPress, primary }: {
  label: string;
  onPress: () => void;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, primary && styles.primaryButton, pressed && styles.pressed]}
    >
      <Text style={[styles.buttonLabel, primary && styles.primaryButtonLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrim: { backgroundColor: 'rgba(23, 17, 28, 0.54)', pointerEvents: 'none' },
  unavailable: {
    flex: 1,
    gap: 22,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 25,
    backgroundColor: SwasColors.deepPlum,
  },
  scrollContent: { flexGrow: 1 },
  frame: {
    alignSelf: 'center',
    flexGrow: 1,
    gap: 28,
    maxWidth: 560,
    paddingHorizontal: 24,
    paddingVertical: 22,
    width: '100%',
  },
  setupFrame: { gap: 14, paddingTop: 24, paddingBottom: 14 },
  title: {
    color: SwasColors.cream,
    fontFamily: SwasFonts.display,
    fontSize: 39,
    lineHeight: 45,
    textAlign: 'center',
    textShadowColor: '#241529',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
  description: {
    alignSelf: 'center',
    color: SwasColors.cream,
    fontFamily: SwasFonts.body,
    fontSize: 16,
    lineHeight: 22,
    maxWidth: 380,
    textAlign: 'center',
    textShadowColor: '#241529',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  middle: { flexGrow: 1, justifyContent: 'center' },
  guidance: {
    alignItems: 'center',
    backgroundColor: 'rgba(22, 15, 29, 0.86)',
    borderColor: 'rgba(255, 247, 252, 0.30)',
    borderRadius: 26,
    borderWidth: 1,
    gap: 17,
    paddingHorizontal: 24,
    paddingVertical: 26,
  },
  stepCount: {
    fontFamily: SwasFonts.strong,
    fontSize: 14,
    textAlign: 'center',
  },
  progress: { alignSelf: 'center', flexDirection: 'row', gap: 5, width: '66%', maxWidth: 190 },
  segment: { backgroundColor: 'rgba(255, 247, 252, 0.24)', borderRadius: 3, flex: 1, height: 4 },
  previousSegment: { opacity: 0.58 },
  cue: { alignSelf: 'stretch', alignItems: 'center', gap: 12 },
  stepTitle: {
    color: SwasColors.cream,
    fontFamily: SwasFonts.display,
    fontSize: 38,
    lineHeight: 43,
    textAlign: 'center',
  },
  detail: {
    color: SwasColors.cream,
    fontFamily: SwasFonts.body,
    fontSize: 17,
    lineHeight: 26,
    maxWidth: 360,
    textAlign: 'center',
  },
  timer: {
    color: SwasColors.cream,
    fontFamily: SwasFonts.strong,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  largeTimer: { fontFamily: SwasFonts.display, fontSize: 50, lineHeight: 57 },
  audioError: { color: SwasColors.cream, fontFamily: SwasFonts.body, textAlign: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  setupFooter: { backgroundColor: 'rgba(22, 15, 29, 0.92)', paddingHorizontal: 24, paddingVertical: 11 },
  setupActions: { alignSelf: 'center', width: '100%', maxWidth: 512 },
  button: {
    alignItems: 'center',
    backgroundColor: 'rgba(22, 17, 31, 0.84)',
    borderColor: 'rgba(255, 243, 249, 0.40)',
    borderRadius: 25,
    borderWidth: 1,
    flexGrow: 1,
    flexBasis: '40%',
    justifyContent: 'center',
    minHeight: 50,
    minWidth: 120,
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  primaryButton: { backgroundColor: SwasColors.cream, borderColor: SwasColors.cream },
  pressed: { opacity: 0.75 },
  buttonLabel: {
    color: SwasColors.cream,
    fontFamily: SwasFonts.strong,
    fontSize: 15,
    textAlign: 'center',
  },
  primaryButtonLabel: { color: SwasColors.ink },
});
