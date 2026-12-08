import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  BreathingSettingsPanel,
  createDefaultSettingsDraft,
  readSettingsDraft,
} from '@/components/breathing-settings';
import { getMood, MOODS, type MoodId } from '@/constants/moods';
import { SwasColors, SwasFonts } from '@/constants/swas-theme';

type MoodCardProps = {
  mood: (typeof MOODS)[number];
  minHeight: number;
  selected: boolean;
  onSelect: () => void;
};

function MoodCard({ mood, minHeight, selected, onSelect }: MoodCardProps) {
  return (
    <Pressable
      accessibilityLabel={mood.name}
      accessibilityRole="radio"
      aria-checked={selected}
      onPress={onSelect}
      style={({ pressed }) => [
        styles.cardFrame,
        selected && styles.cardFrameSelected,
        pressed && styles.cardPressed,
      ]}>
      <View style={[styles.card, { backgroundColor: mood.backgroundColor, minHeight }]}>
        <Image
          accessible={false}
          source={mood.artwork}
          contentFit="cover"
          contentPosition={{ left: '50%', top: mood.cardPosition }}
          style={StyleSheet.absoluteFill}
        />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: mood.scrim }]} />
        <Text style={styles.moodName}>{mood.name}</Text>
        {selected && (
          <View aria-hidden style={styles.selectedMark}>
            <Text style={styles.checkmark}>✓</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const { fontScale } = useWindowDimensions();
  const cardMinHeight = Math.max(104, 84 * fontScale);
  const [moodId, setMoodId] = useState<MoodId>('unwind');
  const [draft, setDraft] = useState(createDefaultSettingsDraft);
  const mood = getMood(moodId);
  const settings = readSettingsDraft(draft);

  const startControl = (
    <Pressable
      accessibilityLabel={`Start breathing, ${mood.name}`}
      accessibilityRole={settings ? undefined : 'button'}
      aria-disabled={!settings}
      disabled={!settings}
      style={styles.startButton}>
      {({ pressed }) => (
        <View style={[styles.startButtonContent, pressed && styles.startButtonPressed]}>
          <Text style={styles.startButtonLabel}>Start breathing</Text>
        </View>
      )}
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.body}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <View style={styles.page}>
            <View style={styles.header}>
              <Text style={styles.wordmark}>swas</Text>
              <Text accessibilityRole="header" style={styles.title}>
                Choose a mood
              </Text>
            </View>

            <View role="radiogroup" accessibilityLabel="Session mood" style={styles.moodList}>
              {MOODS.map((option) => (
                <MoodCard
                  key={option.id}
                  mood={option}
                  minHeight={cardMinHeight}
                  selected={option.id === mood.id}
                  onSelect={() => setMoodId(option.id)}
                />
              ))}
            </View>

            <BreathingSettingsPanel draft={draft} onChange={setDraft} />
          </View>
        </ScrollView>
        <View style={styles.footer}>
          {!settings && (
            <Text accessibilityLiveRegion="polite" style={styles.footerMessage}>
              Check your session settings to start.
            </Text>
          )}
          <View style={[styles.startButtonFrame, !settings && styles.startButtonDisabled]}>
            {settings ? (
              <Link href={{ pathname: '/session', params: { mood: mood.id, ...settings } }} asChild>
                {startControl}
              </Link>
            ) : startControl}
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: SwasColors.paper,
  },
  body: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 18,
  },
  page: {
    width: '100%',
    maxWidth: 444,
  },
  header: {
    alignItems: 'center',
    gap: 11,
    marginBottom: 20,
  },
  wordmark: {
    fontFamily: SwasFonts.display,
    fontSize: 42,
    letterSpacing: 4,
    color: SwasColors.ink,
    textAlign: 'center',
  },
  title: {
    fontFamily: SwasFonts.display,
    fontSize: 40,
    lineHeight: 46,
    color: SwasColors.ink,
    textAlign: 'center',
  },
  moodList: {
    gap: 6,
  },
  cardFrame: {
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: 19,
    padding: 2,
  },
  cardFrameSelected: {
    borderColor: SwasColors.plum,
  },
  cardPressed: { opacity: 0.85 },
  card: {
    aspectRatio: 2.9,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'flex-start',
    borderRadius: 15,
    paddingHorizontal: 22,
  },
  moodName: {
    fontFamily: SwasFonts.display,
    fontSize: 37,
    color: SwasColors.cream,
    textShadowColor: 'rgba(12, 15, 16, 0.95)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 5,
  },
  selectedMark: {
    position: 'absolute',
    top: 8,
    right: 9,
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: SwasColors.deepPlum,
  },
  checkmark: {
    fontSize: 17,
    color: SwasColors.cream,
  },
  footer: {
    alignItems: 'center',
    backgroundColor: SwasColors.paper,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: SwasColors.lavenderLine,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 8,
  },
  footerMessage: {
    fontFamily: SwasFonts.strong,
    fontSize: 13,
    color: SwasColors.ink,
    textAlign: 'center',
  },
  startButtonFrame: {
    width: '100%',
    maxWidth: 438,
    borderRadius: 22,
    backgroundColor: SwasColors.plum,
  },
  startButtonDisabled: { backgroundColor: '#765d7d' },
  startButton: {
    borderRadius: 22,
  },
  startButtonContent: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 66,
    borderRadius: 22,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  startButtonPressed: {
    backgroundColor: SwasColors.deepPlum,
  },
  startButtonLabel: {
    fontFamily: SwasFonts.strong,
    fontSize: 20,
    color: SwasColors.cream,
    textAlign: 'center',
  },
});
