import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SoundOptions } from '@/components/session-sound-options';
import { useWebRadioGroup } from '@/components/today-radio-group';
import { SwasColors, SwasFonts } from '@/constants/swas-theme';
import {
  BACKGROUND_TRACKS,
  ENDING_CHIMES,
  type BackgroundTrackId,
  type EndingChimeId,
} from '@/constants/sound-library';

type BackgroundTiming = 'throughout' | 'opening';
export type MeditationPreview = 'background' | 'chime';

export type MeditationSettings = {
  durationMinutes: number;
  background: BackgroundTrackId;
  backgroundTiming: BackgroundTiming;
  openingSeconds: number;
  endingChime: EndingChimeId;
  backgroundVolume: number;
};

const TIMING = [
  { id: 'throughout', label: 'Throughout' },
  { id: 'opening', label: 'Opening only' },
] as const;

const MIN_OPENING_SECONDS = 15;
const MAX_QUIET_MINUTES = 60;

export function openingTimeLimit(durationSeconds: number) {
  return durationSeconds - MIN_OPENING_SECONDS;
}

export function formatMeditationTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

type PreparationStep = { label: string; cue: string };

type MeditationSetupProps = {
  accent: string;
  durationSeconds: number;
  narrator?: string;
  preparation: readonly PreparationStep[];
  quietOnly: boolean;
  settings: MeditationSettings;
  onChange: (patch: Partial<MeditationSettings>) => void;
  preview: MeditationPreview | null;
  onPreview: (preview: MeditationPreview) => void;
};

export function MeditationSetup({
  accent, durationSeconds, narrator, preparation, quietOnly, settings, onChange, preview, onPreview,
}: MeditationSetupProps) {
  const openingLimit = openingTimeLimit(durationSeconds);
  const openingSeconds = Math.min(settings.openingSeconds, openingLimit);
  const quietSeconds = durationSeconds - openingSeconds;

  return (
    <View style={styles.setup}>
      <View style={styles.panel}>
        {quietOnly ? (
          <Stepper
            label="Meditation duration"
            display={`${settings.durationMinutes} min`}
            accessibleValue={`${settings.durationMinutes} ${settings.durationMinutes === 1 ? 'minute' : 'minutes'}`}
            accent={accent}
            canDecrease={settings.durationMinutes > 1}
            canIncrease={settings.durationMinutes < MAX_QUIET_MINUTES}
            onDecrease={() => onChange({ durationMinutes: settings.durationMinutes - 1 })}
            onIncrease={() => onChange({ durationMinutes: settings.durationMinutes + 1 })}
          />
        ) : (
          <>
            <Text style={styles.label}>{narrator ? 'Voice-guided meditation' : 'Self-guided meditation'}</Text>
            {narrator && <Text style={styles.detail}>Narrated by {narrator}</Text>}
            <Text style={styles.detail}>Duration {formatMeditationTime(durationSeconds)}</Text>
          </>
        )}
      </View>

      {preparation.length > 0 && <PreparationPanel steps={preparation} accent={accent} />}

      <View style={styles.panel}>
        <SoundOptions
          label="Background sound"
          accent={accent}
          options={BACKGROUND_TRACKS}
          selected={settings.background}
          onSelect={(background) => onChange({ background })}
          volume={settings.backgroundVolume}
          onVolumeChange={(backgroundVolume) => onChange({ backgroundVolume })}
        />
        {settings.background !== 'none' && (
          <PreviewButton
            label={preview === 'background' ? 'Stop background preview' : 'Preview background sound'}
            accent={accent}
            onPress={() => onPreview('background')}
          />
        )}
        {settings.background !== 'none' && (
          <>
            <ChoiceGroup
              label="Background sound timing"
              options={TIMING}
              selected={settings.backgroundTiming}
              onSelect={(backgroundTiming) => onChange({ backgroundTiming })}
              accent={accent}
            />
            {settings.backgroundTiming === 'opening' && (
              <>
                <Stepper
                  label="Opening length"
                  display={formatMeditationTime(openingSeconds)}
                  accessibleValue={`${openingSeconds} seconds`}
                  accent={accent}
                  canDecrease={openingSeconds > MIN_OPENING_SECONDS}
                  canIncrease={openingSeconds < openingLimit}
                  onDecrease={() => onChange({ openingSeconds: Math.max(MIN_OPENING_SECONDS, openingSeconds - 15) })}
                  onIncrease={() => onChange({ openingSeconds: Math.min(openingLimit, openingSeconds + 15) })}
                />
                <Text style={styles.detail} accessibilityLiveRegion="polite">
                  {narrator ? 'Without background sound' : 'Quiet period'} {formatMeditationTime(quietSeconds)}
                </Text>
              </>
            )}
          </>
        )}
      </View>

      <View style={styles.panel}>
        <SoundOptions
          label="Ending chime"
          accent={accent}
          options={ENDING_CHIMES}
          selected={settings.endingChime}
          onSelect={(endingChime) => onChange({ endingChime })}
        />
        {settings.endingChime !== 'none' && (
          <>
            <Text style={styles.detail}>Plays once when the timer finishes.</Text>
            <PreviewButton
              label={preview === 'chime' ? 'Stop chime preview' : 'Preview ending chime'}
              accent={accent}
              onPress={() => onPreview('chime')}
            />
          </>
        )}
      </View>
    </View>
  );
}

function PreparationPanel({ steps, accent }: { steps: readonly PreparationStep[]; accent: string }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <View style={styles.panel}>
      <Pressable
        accessibilityRole="button"
        aria-expanded={expanded}
        onPress={() => setExpanded((visible) => !visible)}
        style={({ pressed }) => [styles.preparationToggle, pressed && styles.pressed]}
      >
        <Text style={styles.label}>Before you start</Text>
        <Text aria-hidden style={[styles.stepSymbol, { color: accent }]}>{expanded ? '−' : '+'}</Text>
      </Pressable>
      {expanded && (
        <View style={styles.preparationSteps}>
          {steps.map(({ label, cue }, index) => (
            <View key={`${index}-${label}`} style={styles.field}>
              <Text style={styles.label}>{label}</Text>
              <Text style={styles.detail}>{cue}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function ChoiceGroup<T extends string>({ label, options, selected, onSelect, accent }: {
  label: string;
  options: readonly { id: T; label: string }[];
  selected: T;
  onSelect: (id: T) => void;
  accent: string;
}) {
  const radio = useWebRadioGroup(options.map(({ id }) => id), selected, onSelect);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View role="radiogroup" accessibilityLabel={label} style={styles.choices}>
        {options.map(({ id, label: option }, index) => (
          <Pressable
            key={id}
            {...radio(index)}
            accessibilityRole="radio"
            aria-checked={id === selected}
            onPress={() => onSelect(id)}
            style={({ pressed }) => [
              styles.choice,
              id === selected && { ...styles.selected, borderColor: accent },
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.choiceLabel}>{option}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Stepper({
  label, display, accessibleValue, accent, canDecrease, canIncrease, onDecrease, onIncrease,
}: {
  label: string;
  display: string;
  accessibleValue: string;
  accent: string;
  canDecrease: boolean;
  canIncrease: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
}) {
  const controls = [
    { name: 'Decrease', symbol: '−', enabled: canDecrease, press: onDecrease },
    { name: 'Increase', symbol: '+', enabled: canIncrease, press: onIncrease },
  ];
  const [decrease, increase] = controls.map(({ name, symbol, enabled, press }) => (
    <Pressable
      key={name}
      accessibilityLabel={`${name} ${label.toLowerCase()}`}
      accessibilityRole="button"
      disabled={!enabled}
      onPress={press}
      style={({ pressed }) => [styles.stepButton, !enabled && styles.disabled, pressed && styles.pressed]}
    >
      <Text aria-hidden style={[styles.stepSymbol, { color: accent }]}>{symbol}</Text>
    </Pressable>
  ));

  return (
    <View style={styles.stepperRow}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.stepper}>
        {decrease}
        <Text
          accessibilityLabel={`${label} ${accessibleValue}`}
          accessibilityLiveRegion="polite"
          style={styles.stepValue}
        >
          {display}
        </Text>
        {increase}
      </View>
    </View>
  );
}

function PreviewButton({ label, onPress, accent }: { label: string; onPress: () => void; accent: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.preview, pressed && styles.pressed]}
    >
      <Text style={[styles.previewLabel, { color: accent }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  setup: { gap: 14 },
  panel: {
    gap: 10,
    backgroundColor: 'rgba(22, 15, 29, 0.86)',
    borderColor: 'rgba(255, 247, 252, 0.26)',
    borderRadius: 22,
    borderWidth: 1,
    padding: 14,
  },
  field: { gap: 8 },
  preparationToggle: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  preparationSteps: { gap: 15, paddingBottom: 4 },
  label: { color: SwasColors.cream, fontFamily: SwasFonts.strong, fontSize: 15 },
  detail: { color: SwasColors.cream, fontFamily: SwasFonts.body, fontSize: 14, lineHeight: 20 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  choice: {
    flexGrow: 1,
    minHeight: 44,
    minWidth: 105,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 247, 252, 0.24)',
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  selected: { backgroundColor: '#4a4056' },
  choiceLabel: { color: SwasColors.cream, fontFamily: SwasFonts.strong, fontSize: 14, textAlign: 'center' },
  pressed: { opacity: 0.72 },
  disabled: { opacity: 0.42 },
  stepperRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  stepButton: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  stepSymbol: { fontFamily: SwasFonts.strong, fontSize: 19 },
  stepValue: { color: SwasColors.cream, fontFamily: SwasFonts.strong, fontSize: 14, minWidth: 50, textAlign: 'center' },
  preview: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', paddingHorizontal: 7 },
  previewLabel: { fontFamily: SwasFonts.strong, fontSize: 14, textDecorationLine: 'underline' },
});
