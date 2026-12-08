import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useWebRadioGroup } from '@/components/today-radio-group';
import {
  BREATHING_SETTING_LIMITS,
  DEFAULT_BREATHING_SETTINGS,
  parseBreathingSetting,
  type BreathingSettings,
} from '@/constants/breathing-session';
import { CUE_STYLES, type CueStyleId } from '@/constants/cue-styles';
import type { Mood } from '@/constants/moods';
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
  mood: Mood;
  cueStyle: CueStyleId | null;
  onCueStyleChange: (value: CueStyleId | null) => void;
  onSaveRoutine?: (name: string) => void;
};

const cueOptions = [
  { id: null, name: 'Automatic', description: 'Use the animation for the selected mood.' },
  ...CUE_STYLES,
] as const;
const cueIds = cueOptions.map(({ id }) => id);

function CueStylePicker({
  mood,
  cueStyle,
  onCueStyleChange,
}: Pick<BreathingSettingsPanelProps, 'mood' | 'cueStyle' | 'onCueStyleChange'>) {
  const radio = useWebRadioGroup(cueIds, cueStyle, onCueStyleChange);
  const selected = CUE_STYLES.find(({ id }) => id === (cueStyle ?? mood.cueStyle));

  return (
    <View style={styles.extraSection}>
      <Text accessibilityRole="header" style={styles.fieldLabel}>Animation style</Text>
      <View role="radiogroup" accessibilityLabel="Animation style" style={styles.cueOptions}>
        {cueOptions.map((option, index) => (
          <Pressable
            key={option.id ?? 'automatic'}
            {...radio(index)}
            accessibilityRole="radio"
            accessibilityLabel={option.name}
            accessibilityHint={option.description}
            aria-checked={cueStyle === option.id}
            onPress={() => onCueStyleChange(option.id)}
            style={[styles.cueOption, cueStyle === option.id && styles.cueOptionSelected]}>
            <Text style={[styles.cueLabel, cueStyle === option.id && styles.cueLabelSelected]}>
              {option.name}
            </Text>
          </Pressable>
        ))}
      </View>
      {selected && (
        <Text accessibilityLiveRegion="polite" style={styles.secondary}>
          {cueStyle === null ? `Uses ${selected.name} for ${mood.name}.` : selected.description}
        </Text>
      )}
    </View>
  );
}

function SaveRoutineForm({ onSave }: { onSave?: (name: string) => void }) {
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const [savedName, setSavedName] = useState<string>();
  const cleanName = name.trim();

  const cancel = () => {
    Keyboard.dismiss();
    setNaming(false);
  };

  const save = () => {
    if (!onSave || !cleanName) return;

    onSave(cleanName);
    setName('');
    setSavedName(cleanName);
    cancel();
  };

  return (
    <View style={styles.extraSection}>
      {naming ? (
        <>
          <Text style={styles.fieldLabel}>Routine name</Text>
          <TextInput
            accessibilityLabel="Routine name"
            autoFocus
            autoCapitalize="sentences"
            placeholder="Afternoon reset"
            placeholderTextColor="#735c78"
            maxLength={40}
            returnKeyType="done"
            value={name}
            onChangeText={setName}
            onSubmitEditing={save}
            style={styles.nameInput}
          />
          <View style={styles.formActions}>
            <Pressable
              accessibilityRole="button"
              disabled={!onSave || !cleanName}
              onPress={save}
              style={[styles.saveButton, (!onSave || !cleanName) && styles.saveButtonDisabled]}>
              <Text style={styles.saveLabel}>Save routine</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={cancel} style={styles.reset}>
              <Text style={styles.resetLabel}>Cancel</Text>
            </Pressable>
          </View>
        </>
      ) : (
        <Pressable
          accessibilityRole="button"
          disabled={!onSave}
          onPress={() => {
            setSavedName(undefined);
            setNaming(true);
          }}
          style={[styles.saveButton, !onSave && styles.saveButtonDisabled]}>
          <Text style={styles.saveLabel}>Save as routine</Text>
        </Pressable>
      )}
      {savedName && (
        <Text accessibilityLiveRegion="polite" style={styles.secondary}>{`Saved “${savedName}”.`}</Text>
      )}
    </View>
  );
}

export function BreathingSettingsPanel({
  draft,
  onChange,
  mood,
  cueStyle,
  onCueStyleChange,
  onSaveRoutine,
}: BreathingSettingsPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const sessionMinutes = parseBreathingSetting('sessionMinutes', draft.sessionMinutes);
  const length =
    sessionMinutes === undefined
      ? 'Check the session length'
      : `${sessionMinutes} ${sessionMinutes === 1 ? 'minute' : 'minutes'}`;
  const styleSummary = CUE_STYLES.find(({ id }) => id === cueStyle)?.name ?? 'Mood animation';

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
          <Text style={styles.secondary}>{`${length} · ${styleSummary}`}</Text>
        </View>
        <Text aria-hidden style={styles.toggleIcon}>
          {expanded ? '−' : '+'}
        </Text>
      </Pressable>

      {expanded && (
        <View style={styles.options}>
          <CueStylePicker mood={mood} cueStyle={cueStyle} onCueStyleChange={onCueStyleChange} />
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
            <Text style={styles.resetLabel}>Restore timing defaults</Text>
          </Pressable>
          <SaveRoutineForm onSave={onSaveRoutine} />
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
  extraSection: { gap: 8, paddingVertical: 5, marginBottom: 5 },
  cueOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cueOption: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: SwasColors.lavenderLine,
    backgroundColor: SwasColors.paper,
  },
  cueOptionSelected: { borderColor: SwasColors.plum, backgroundColor: SwasColors.plum },
  cueLabel: { fontFamily: SwasFonts.strong, fontSize: 13, color: SwasColors.plum },
  cueLabelSelected: { color: SwasColors.cream },
  nameInput: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: SwasColors.plum,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
    backgroundColor: SwasColors.paper,
    fontFamily: SwasFonts.body,
    color: SwasColors.ink,
    fontSize: 16,
  },
  formActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 11 },
  saveButton: {
    minHeight: 44,
    justifyContent: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 11,
    backgroundColor: SwasColors.plum,
  },
  saveButtonDisabled: { backgroundColor: '#765d7d' },
  saveLabel: { color: SwasColors.cream, fontFamily: SwasFonts.strong, fontSize: 14 },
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
