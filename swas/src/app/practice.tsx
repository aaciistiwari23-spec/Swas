import { Image } from 'expo-image';
import { Stack, useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect } from 'react';
import { AccessibilityInfo, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import MoodAtmosphere from '@/components/mood-atmosphere';
import { getMood } from '@/constants/moods';
import { getPractice, type Practice } from '@/constants/practices';
import { SwasColors, SwasFonts } from '@/constants/swas-theme';
import { formatSessionCountdown, useSessionClock, useSessionReducedMotion } from '@/hooks/use-session-clock';
import { useSwas } from '@/state/swas-store';

const meditationArt = require('@/assets/moods/meditation.jpg');

export default function PracticeRoute() {
  const { practiceId } = useLocalSearchParams<{ practiceId?: string | string[] }>();
  const practice = getPractice(practiceId);

  if (practice?.kind !== 'mindfulness' || practice.steps.length === 0) {
    return <UnavailablePractice />;
  }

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

function MindfulnessPractice({ practice }: { practice: Extract<Practice, { kind: 'mindfulness' }> }) {
  const router = useRouter();
  const focused = useIsFocused();
  const reduceMotion = useSessionReducedMotion();
  const { recordSession } = useSwas();
  const mood = getMood(practice.mood);
  const durationMs = practice.durationMinutes * 60_000;
  const stepDuration = durationMs / practice.steps.length;

  const getNextCueDelay = useCallback((elapsedMs: number) => {
    const nextBoundary = (Math.floor(elapsedMs / stepDuration) + 1) * stepDuration;
    return nextBoundary - elapsedMs;
  }, [stepDuration]);

  const onComplete = useCallback(({ id, completedAt }: { id: string; completedAt: string }) => {
    recordSession({
      id,
      completedAt,
      durationSeconds: practice.durationMinutes * 60,
      title: practice.title,
      mood: practice.mood,
      kind: 'mindfulness',
      practiceId: practice.id,
    });
  }, [practice, recordSession]);

  const clock = useSessionClock({ durationMs, focused, getNextCueDelay, onComplete });
  const stepIndex = Math.min(practice.steps.length - 1, Math.floor(clock.elapsedMs / stepDuration));
  const step = practice.steps[stepIndex];
  const countdown = formatSessionCountdown(durationMs, clock.elapsedMs);
  const announcement = clock.complete
    ? 'Practice complete'
    : clock.paused ? 'Practice paused' : `${step.label}. ${step.cue}`;

  useEffect(() => {
    if (focused && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibilityWithOptions(announcement, { queue: true });
    }
  }, [announcement, focused]);

  const leave = () => {
    clock.pause();
    router.dismissTo('/library');
  };

  return (
    <View style={[styles.screen, { backgroundColor: mood.backgroundColor }]}>
      <StatusBar style="light" />
      {practice.id === 'arrive-here' ? (
        <View aria-hidden style={StyleSheet.absoluteFill}>
          <Image accessible={false} contentFit="cover" source={meditationArt} style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, styles.scrim]} />
        </View>
      ) : (
        <MoodAtmosphere mood={mood} motionEnabled={focused && !clock.paused && !clock.complete && !reduceMotion} />
      )}
      <SafeAreaView style={styles.screen}>
        <ScrollView
          bounces={false}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.frame}>
            <Text accessibilityRole="header" style={styles.title}>{practice.title}</Text>

            <View style={styles.middle}>
              <View style={styles.guidance}>
                {clock.complete ? (
                  <View accessibilityLiveRegion="polite" style={styles.cue}>
                    <Text accessibilityRole="header" style={styles.stepTitle}>Practice complete</Text>
                    <Text style={styles.detail}>Find this practice in Progress.</Text>
                  </View>
                ) : (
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
                    <Text
                      accessibilityRole="timer"
                      accessibilityLabel={clock.paused ? `Paused, ${countdown.label}` : countdown.label}
                      style={styles.timer}
                    >
                      {clock.paused ? `Paused · ${countdown.text}` : countdown.text}
                    </Text>
                  </>
                )}
              </View>
            </View>

            <View style={styles.actions}>
              <PracticeButton
                label={clock.complete ? 'Begin again' : clock.paused ? 'Resume' : 'Pause'}
                onPress={clock.complete ? clock.restart : clock.paused ? clock.resume : clock.pause}
                primary
              />
              <PracticeButton label={clock.complete ? 'Back to library' : 'End practice'} onPress={leave} />
            </View>
          </View>
        </ScrollView>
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
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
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
