import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useWebRadioGroup } from '@/components/today-radio-group';
import { SwasColors, SwasFonts } from '@/constants/swas-theme';

type SoundOption<T extends string | null> = {
  id: T;
  label: string;
  description?: string;
};

type SoundOptionsProps<T extends string | null> = {
  label: string;
  accent: string;
  description?: string;
  options: readonly SoundOption<T>[];
  selected: T;
  onSelect: (id: T) => void;
  volume?: number;
  onVolumeChange?: (level: number) => void;
};

export function SoundOptions<T extends string | null>({
  label,
  accent,
  description,
  options,
  selected,
  onSelect,
  volume,
  onVolumeChange,
}: SoundOptionsProps<T>) {
  const radio = useWebRadioGroup(options.map(({ id }) => id), selected, onSelect);

  return (
    <View style={styles.group}>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.label}>{label}</Text>
        {description && <Text style={styles.description}>{description}</Text>}
      </View>
      <View accessibilityLabel={label} role="radiogroup" style={styles.options}>
        {options.map((option, index) => (
          <Pressable
            key={option.id ?? 'off'}
            {...radio(index)}
            accessibilityLabel={option.label}
            accessibilityHint={option.description}
            accessibilityRole="radio"
            aria-checked={selected === option.id}
            onPress={() => onSelect(option.id)}
            style={({ pressed }) => [
              styles.option,
              selected === option.id && [styles.optionSelected, { borderColor: accent }],
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.optionLabel}>{option.label}</Text>
          </Pressable>
        ))}
      </View>
      {volume !== undefined && onVolumeChange && (
        <VolumeStepper label={label} accent={accent} level={volume} onChange={onVolumeChange} />
      )}
    </View>
  );
}

function VolumeStepper({ label, accent, level, onChange }: {
  label: string;
  accent: string;
  level: number;
  onChange: (level: number) => void;
}) {
  const percent = Math.min(100, Math.max(0, Math.round(level * 100)));

  return (
    <View style={styles.volumeRow}>
      <Text style={styles.label}>Volume</Text>
      <View style={styles.volumeControls}>
        <Pressable
          accessibilityLabel={`Decrease ${label.toLowerCase()} volume`}
          accessibilityRole="button"
          disabled={percent === 0}
          onPress={() => onChange(Math.max(0, percent - 10) / 100)}
          style={({ pressed }) => [styles.volumeButton, percent === 0 && styles.disabled, pressed && styles.pressed]}
        >
          <Text aria-hidden style={[styles.stepperGlyph, { color: accent }]}>−</Text>
        </Pressable>
        <Text
          accessibilityLabel={`${label} volume, ${percent} percent`}
          accessibilityLiveRegion="polite"
          style={styles.volumeValue}
        >
          {percent}%
        </Text>
        <Pressable
          accessibilityLabel={`Increase ${label.toLowerCase()} volume`}
          accessibilityRole="button"
          disabled={percent === 100}
          onPress={() => onChange(Math.min(100, percent + 10) / 100)}
          style={({ pressed }) => [styles.volumeButton, percent === 100 && styles.disabled, pressed && styles.pressed]}
        >
          <Text aria-hidden style={[styles.stepperGlyph, { color: accent }]}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 7 },
  heading: { gap: 3 },
  label: {
    color: SwasColors.cream,
    fontFamily: SwasFonts.strong,
    fontSize: 14,
  },
  description: {
    color: '#ded1e1',
    fontFamily: SwasFonts.body,
    fontSize: 13,
  },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  option: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 243, 249, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  optionSelected: { backgroundColor: '#4a4056' },
  optionLabel: {
    color: SwasColors.cream,
    fontFamily: SwasFonts.strong,
    fontSize: 13,
    textAlign: 'center',
  },
  volumeRow: {
    minHeight: 44,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5,
  },
  volumeControls: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  volumeButton: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 13,
  },
  volumeValue: {
    minWidth: 40,
    color: SwasColors.cream,
    fontFamily: SwasFonts.body,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  stepperGlyph: { fontFamily: SwasFonts.strong, fontSize: 19 },
  disabled: { opacity: 0.55 },
  pressed: { backgroundColor: '#3d3647' },
});
