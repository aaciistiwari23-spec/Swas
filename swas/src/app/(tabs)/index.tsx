import { Image } from 'expo-image';
import { Link, useIsFocused } from 'expo-router';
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
  createSettingsDraft,
  readSettingsDraft,
} from '@/components/breathing-settings';
import { SavedRoutines } from '@/components/saved-routines';
import { useWebRadioGroup, type RadioKeyboardProps } from '@/components/today-radio-group';
import { getMood, MOODS } from '@/constants/moods';
import { SwasColors, SwasFonts } from '@/constants/swas-theme';
import { useHydrated } from '@/hooks/use-hydrated';
import { useSwas } from '@/state/swas-store';

const swasMark = require('@/assets/branding/swas-mark.png');
const libraryArtwork = require('@/assets/moods/meditation.jpg');
const moodIds = MOODS.map(({ id }) => id);

type MoodCardProps = {
  mood: (typeof MOODS)[number];
  minHeight: number;
  columns: 1 | 2 | 3;
  selected: boolean;
  onSelect: () => void;
  keyboard: RadioKeyboardProps;
};

function MoodCard({ mood, minHeight, columns, selected, onSelect, keyboard }: MoodCardProps) {
  return (
    <Pressable
      {...keyboard}
      accessibilityLabel={mood.name}
      accessibilityRole="radio"
      aria-checked={selected}
      onPress={onSelect}
      style={({ pressed }) => [
        styles.cardFrame,
        columns === 2 && styles.twoColumnFrame,
        columns === 3 && styles.threeColumnFrame,
        selected && styles.cardFrameSelected,
        pressed && styles.cardPressed,
      ]}>
      <View style={[
        styles.card,
        columns === 1 && styles.singleColumnCard,
        columns === 3 && styles.desktopCard,
        { backgroundColor: mood.backgroundColor, minHeight },
      ]}>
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
  const { fontScale, width } = useWindowDimensions();
  const focused = useIsFocused();
  const hydrated = useHydrated();
  const wide = hydrated && width >= 1050;
  const singleColumn = fontScale >= 1.6 || (hydrated && width < 300);
  const columns = singleColumn ? 1 : wide ? 3 : 2;
  const cardMinHeight = Math.max(wide ? 132 : 89, 72 * fontScale);
  const {
    moodId, sessionSettings, cueStyle, routines, setMoodId, setSessionSettings,
    setCueStyle, saveRoutine, removeRoutine,
  } = useSwas();
  const [localDraft, setLocalDraft] = useState<ReturnType<typeof createSettingsDraft>>();
  const draft = localDraft ?? createSettingsDraft(sessionSettings);
  const mood = getMood(moodId);
  const moodRadio = useWebRadioGroup(moodIds, mood.id, setMoodId);
  const settings = readSettingsDraft(draft);

  const changeSettings = (next: typeof draft) => {
    setLocalDraft(next);
    const valid = readSettingsDraft(next);
    if (valid) setSessionSettings(valid);
  };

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
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.screen, Platform.OS === 'web' && !focused && styles.inactive]}>
      <KeyboardAvoidingView
        style={styles.body}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <View style={[styles.page, wide && styles.widePage]}>
            <View style={styles.header}>
              <View style={styles.brand}>
                <Image accessible={false} source={swasMark} style={styles.mark} contentFit="contain" />
                <Text style={styles.wordmark}>swas</Text>
              </View>
              <Text accessibilityRole="header" style={styles.title}>
                Choose a mood
              </Text>
            </View>

            <View
              role="radiogroup"
              accessibilityLabel="Session mood"
              style={[styles.moodList, columns > 1 && styles.moodGrid]}>
              {MOODS.map((option, index) => (
                <MoodCard
                  key={option.id}
                  mood={option}
                  minHeight={cardMinHeight}
                  columns={columns}
                  selected={option.id === mood.id}
                  onSelect={() => setMoodId(option.id)}
                  keyboard={moodRadio(index)}
                />
              ))}
            </View>

            <BreathingSettingsPanel
              draft={draft}
              onChange={changeSettings}
              mood={mood}
              cueStyle={cueStyle}
              onCueStyleChange={setCueStyle}
              onSaveRoutine={settings
                ? (name) => saveRoutine({ name, moodId: mood.id, sessionSettings: settings, cueStyle })
                : undefined}
            />
            <SavedRoutines routines={routines} onRemove={removeRoutine} />
            <Link href="/library" asChild>
              <Pressable accessibilityLabel="Explore the practice library" style={styles.libraryCard}>
                <Image accessible={false} source={libraryArtwork} style={StyleSheet.absoluteFill} contentFit="cover" />
                <View style={[StyleSheet.absoluteFill, styles.libraryShade]} />
                <Text accessibilityRole="header" style={styles.libraryTitle}>Practice library</Text>
                <Text style={styles.libraryDescription}>Find a guided practice</Text>
              </Pressable>
            </Link>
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
              <Link
                href={{ pathname: '/session', params: {
                  mood: mood.id,
                  ...settings,
                  ...(cueStyle ? { cue: cueStyle } : {}),
                } }}
                asChild>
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
  inactive: { display: 'none' },
  body: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 22,
  },
  page: {
    width: '100%',
    maxWidth: 444,
  },
  widePage: { maxWidth: 948 },
  header: {
    alignItems: 'flex-start',
    gap: 9,
    paddingHorizontal: 3,
    marginBottom: 15,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  mark: { width: 38, height: 38 },
  wordmark: {
    fontFamily: SwasFonts.display,
    fontSize: 32,
    letterSpacing: 2,
    color: SwasColors.ink,
  },
  title: {
    fontFamily: SwasFonts.display,
    fontSize: 40,
    lineHeight: 46,
    color: SwasColors.ink,
  },
  moodList: {
    gap: 8,
  },
  moodGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  cardFrame: {
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: 19,
    padding: 2,
  },
  cardFrameSelected: {
    borderColor: SwasColors.plum,
  },
  twoColumnFrame: { flexBasis: '47%', flexGrow: 1 },
  threeColumnFrame: { flexBasis: '31%', flexGrow: 1 },
  cardPressed: { opacity: 0.85 },
  card: {
    aspectRatio: 1.65,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    alignItems: 'flex-start',
    borderRadius: 15,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  singleColumnCard: { aspectRatio: 2.9 },
  desktopCard: { aspectRatio: 1.7, paddingHorizontal: 18, paddingVertical: 13 },
  moodName: {
    fontFamily: SwasFonts.display,
    fontSize: 32,
    lineHeight: 35,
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
  libraryCard: {
    overflow: 'hidden',
    borderRadius: 18,
    marginTop: 16,
    marginHorizontal: 3,
    backgroundColor: SwasColors.deepPlum,
    paddingVertical: 20,
    paddingHorizontal: 20,
  },
  libraryShade: { backgroundColor: 'rgba(40, 22, 50, 0.66)' },
  libraryTitle: {
    color: SwasColors.cream,
    fontFamily: SwasFonts.display,
    fontSize: 30,
  },
  libraryDescription: {
    color: SwasColors.cream,
    fontFamily: SwasFonts.strong,
    fontSize: 14,
    marginTop: 5,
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
