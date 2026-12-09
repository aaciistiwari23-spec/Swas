import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { SoundOptions } from '@/components/session-sound-options';
import {
  BACKGROUND_TRACKS,
  BREATH_CUES,
  getBackgroundTrack,
  getBreathCue,
  type BackgroundTrackId,
  type BreathCueId,
} from '@/constants/sound-library';
import { SwasColors, SwasFonts } from '@/constants/swas-theme';

type SoundLayer<T extends string> = {
  id: T;
  onSelect: (id: T) => void;
  volume: number;
  onVolumeChange: (level: number) => void;
};

type BreathingSoundMixerProps = {
  accent: string;
  breath: SoundLayer<BreathCueId>;
  background: SoundLayer<BackgroundTrackId>;
  hapticsEnabled: boolean;
  onChangeHaptics: (enabled: boolean) => void;
  onPlaySelected?: () => void;
  onTurnBothOff: () => void;
  audioError: string | null;
};

export function BreathingSoundMixer({
  accent,
  breath,
  background,
  hapticsEnabled,
  onChangeHaptics,
  onPlaySelected,
  onTurnBothOff,
  audioError,
}: BreathingSoundMixerProps) {
  const [expanded, setExpanded] = useState(false);
  const canUseHaptics = Platform.OS === 'ios' || Platform.OS === 'android';
  const hasSoundChoices = breath.id !== 'none' || background.id !== 'none';
  const summary = `Breath cue: ${getBreathCue(breath.id).label} · Background: ${getBackgroundTrack(background.id).label}`;

  return (
    <View style={styles.panel}>
      <Pressable
        accessibilityLabel="Sound & haptics"
        accessibilityHint={summary}
        accessibilityRole="button"
        aria-expanded={expanded}
        onPress={() => setExpanded((open) => !open)}
        style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}
      >
        <View style={styles.titleBlock}>
          <Text style={styles.title}>Sound &amp; haptics</Text>
          <Text style={styles.summary}>{summary}</Text>
        </View>
        <Text aria-hidden style={[styles.toggleIcon, { color: accent }]}>{expanded ? '−' : '+'}</Text>
      </Pressable>

      {audioError && (
        <Text accessibilityLiveRegion="polite" style={styles.status}>{audioError}</Text>
      )}
      {onPlaySelected && (
        <Pressable
          accessibilityRole="button"
          onPress={onPlaySelected}
          style={({ pressed }) => [styles.playButton, pressed && styles.playPressed]}
        >
          <Text style={styles.playLabel}>Play selected sounds</Text>
        </Pressable>
      )}

      {expanded && (
        <View style={styles.mixer}>
          <SoundOptions
            label="Breath cue"
            accent={accent}
            description="Follows your inhale and exhale."
            options={BREATH_CUES}
            selected={breath.id}
            onSelect={breath.onSelect}
            volume={breath.volume}
            onVolumeChange={breath.onVolumeChange}
          />
          <View style={styles.divider} />
          <SoundOptions
            label="Background"
            accent={accent}
            description="Plays continuously during the session."
            options={BACKGROUND_TRACKS}
            selected={background.id}
            onSelect={background.onSelect}
            volume={background.volume}
            onVolumeChange={background.onVolumeChange}
          />
          <View style={styles.divider} />
          <Pressable
            accessibilityLabel="Haptics"
            accessibilityRole="switch"
            aria-checked={canUseHaptics && hapticsEnabled}
            disabled={!canUseHaptics}
            onPress={() => onChangeHaptics(!hapticsEnabled)}
            style={({ pressed }) => [styles.haptics, pressed && styles.pressed]}
          >
            <Text style={styles.title}>Haptics</Text>
            <Text style={[styles.title, { color: accent }]}>
              {canUseHaptics ? (hapticsEnabled ? 'On' : 'Off') : 'Mobile only'}
            </Text>
          </Pressable>
          {hasSoundChoices && (
            <Pressable
              accessibilityRole="button"
              onPress={onTurnBothOff}
              style={({ pressed }) => [styles.muteButton, pressed && styles.pressed]}
            >
              <Text style={[styles.title, { color: accent }]}>Turn both off</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: 2,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 243, 249, 0.28)',
    backgroundColor: 'rgba(22, 17, 31, 0.9)',
    overflow: 'hidden',
  },
  toggle: {
    minHeight: 57,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 9,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  titleBlock: { flex: 1, gap: 2 },
  title: { color: SwasColors.cream, fontFamily: SwasFonts.strong, fontSize: 14 },
  summary: { color: '#ded1e1', fontFamily: SwasFonts.body, fontSize: 13 },
  toggleIcon: { fontFamily: SwasFonts.strong, fontSize: 20 },
  mixer: { gap: 11, paddingHorizontal: 13, paddingTop: 7, paddingBottom: 10 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255, 243, 249, 0.24)' },
  haptics: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 6,
    borderRadius: 11,
    paddingHorizontal: 3,
  },
  status: { color: SwasColors.cream, fontFamily: SwasFonts.body, fontSize: 13, paddingHorizontal: 13, paddingBottom: 7 },
  playButton: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 11,
    paddingVertical: 6,
    marginHorizontal: 13,
    marginBottom: 9,
    borderRadius: 15,
    backgroundColor: SwasColors.cream,
  },
  playLabel: { color: SwasColors.deepPlum, fontFamily: SwasFonts.strong, fontSize: 14 },
  playPressed: { opacity: 0.83 },
  muteButton: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', borderRadius: 11, paddingHorizontal: 3 },
  pressed: { backgroundColor: '#3d3647' },
});
