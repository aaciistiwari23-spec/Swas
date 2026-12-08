import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  BREATHING_SETTING_LIMITS,
  DEFAULT_BREATHING_SETTINGS,
  parseBreathingSetting,
  type BreathingSettings,
} from '@/constants/breathing-session';
import { SwasColors, SwasFonts } from '@/constants/swas-theme';

const fields = [
  { key: 'sessionMinutes', label: 'Session length', unit: 'minutes' },
  { key: 'inhaleSeconds', label: 'Breathe in', unit: 'seconds' },
  { key: 'holdAfterInhaleSeconds', label: 'Hold after inhale', unit: 'seconds' },
  { key: 'exhaleSeconds', label: 'Breathe out', unit: 'seconds' },
  { key: 'holdAfterExhaleSeconds', label: 'Hold after exhale', unit: 'seconds' },
] as const;

type SettingsDraft = Record<keyof BreathingSettings, string>;

export function createSettingsDraft(settings = DEFAULT_BREATHING_SETTINGS): SettingsDraft {
  return Object.fromEntries(
    fields.map(({ key }) => [key, String(settings[key])]),
  ) as SettingsDraft;
}

export function readSettingsDraft(draft: SettingsDraft): BreathingSettings | undefined {
  const entries = fields.map(({ key }) => [key, parseBreathingSetting(key, draft[key])] as const);
  if (entries.some(([, value]) => value === undefined)) {
    return undefined;
  }
  return Object.fromEntries(entries) as BreathingSettings;
}

type BreathingSettingsPanelProps = {
  draft: SettingsDraft;
  onChange: (draft: SettingsDraft) => void;
};

export function BreathingSettingsPanel({ draft, onChange }: BreathingSettingsPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const sessionMinutes = parseBreathingSetting('sessionMinutes', draft.sessionMinutes);
  const length =
    sessionMinutes === undefined
      ? 'Check the session length'
      : `${sessionMinutes} ${sessionMinutes === 1 ? 'minute' : 'minutes'}`;

  const toggleExpanded = () => {
    if (expanded) {
      Keyboard.dismiss();
    }
    setExpanded(!expanded);
  };

  return (
    <View style={styles.panel}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Customize session, ${length}`}
        aria-expanded={expanded}
        onPress={toggleExpanded}
        style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
        <View style={styles.toggleCopy}>
          <Text style={styles.toggleTitle}>Customize session</Text>
          <Text style={styles.secondary}>{length}</Text>
        </View>
        <Text aria-hidden style={styles.toggleIcon}>
          {expanded ? '−' : '+'}
        </Text>
      </Pressable>

      {expanded && (
        <View style={styles.options}>
          {fields.map((field) => {
            const { min, max } = BREATHING_SETTING_LIMITS[field.key];
            const invalid = parseBreathingSetting(field.key, draft[field.key]) === undefined;
            const rangeHint = `Enter a whole number from ${min} to ${max}.`;

            return (
              <View key={field.key} style={styles.field}>
                <View style={styles.fieldCopy}>
                  <Text style={styles.fieldLabel}>{field.label}</Text>
                  <Text style={styles.secondary}>{field.unit}</Text>
                </View>
                <TextInput
                  accessibilityLabel={`${field.label}, ${field.unit}`}
                  accessibilityHint={rangeHint}
                  inputMode="numeric"
                  returnKeyType="done"
                  selectTextOnFocus
                  value={draft[field.key]}
                  onChangeText={(value) => onChange({ ...draft, [field.key]: value })}
                  style={[styles.input, invalid && styles.invalidInput]}
                />
                {invalid && (
                  <Text accessibilityLiveRegion="polite" style={styles.fieldError}>
                    {rangeHint}
                  </Text>
                )}
              </View>
            );
          })}
          <Text style={styles.secondary}>Set either hold to 0 seconds to skip it.</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => onChange(createSettingsDraft())}
            style={({ pressed }) => [styles.reset, pressed && styles.pressed]}>
            <Text style={styles.resetLabel}>Restore defaults</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    marginHorizontal: 3,
    marginTop: 15,
    borderWidth: 1,
    borderColor: SwasColors.lavenderLine,
    borderRadius: 18,
    backgroundColor: SwasColors.cream,
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 58,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 18,
  },
  toggleCopy: { flexShrink: 1 },
  toggleTitle: {
    fontFamily: SwasFonts.strong,
    fontSize: 16,
    color: SwasColors.plum,
  },
  toggleIcon: {
    fontFamily: SwasFonts.body,
    fontSize: 25,
    color: SwasColors.plum,
  },
  pressed: { backgroundColor: SwasColors.paper },
  secondary: {
    fontFamily: SwasFonts.body,
    fontSize: 13,
    color: SwasColors.ink,
  },
  options: {
    gap: 10,
    marginHorizontal: 16,
    paddingTop: 9,
    paddingBottom: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: SwasColors.lavenderLine,
  },
  field: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  fieldCopy: { flex: 1, minWidth: '58%' },
  fieldLabel: {
    fontFamily: SwasFonts.strong,
    fontSize: 15,
    color: SwasColors.ink,
  },
  input: {
    width: 72,
    minHeight: 44,
    borderWidth: 1,
    borderColor: SwasColors.plum,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 5,
    backgroundColor: SwasColors.paper,
    fontFamily: SwasFonts.strong,
    fontSize: 16,
    color: SwasColors.ink,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  invalidInput: { borderColor: '#92264c', borderWidth: 2 },
  fieldError: {
    width: '100%',
    fontFamily: SwasFonts.strong,
    fontSize: 13,
    color: '#92264c',
  },
  reset: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    minHeight: 44,
    borderRadius: 8,
  },
  resetLabel: {
    fontFamily: SwasFonts.strong,
    fontSize: 14,
    color: SwasColors.plum,
    textDecorationLine: 'underline',
  },
});
