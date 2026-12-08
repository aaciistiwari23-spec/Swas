import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CUE_STYLES } from '@/constants/cue-styles';
import { getMood } from '@/constants/moods';
import { SwasColors, SwasFonts } from '@/constants/swas-theme';
import type { SavedRoutine } from '@/state/swas-store';

type SavedRoutinesProps = {
  routines: readonly SavedRoutine[];
  onRemove: (id: string) => void;
};

export function SavedRoutines({ routines, onRemove }: SavedRoutinesProps) {
  const [removingId, setRemovingId] = useState<string>();

  if (routines.length === 0) return null;

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.title}>Saved routines</Text>

      {routines.map((routine) => {
        const mood = getMood(routine.moodId);
        const styleName = CUE_STYLES.find(({ id }) => id === (routine.cueStyle ?? mood.cueStyle))?.name;
        const summary = [mood.name, `${routine.sessionSettings.sessionMinutes} min`, styleName]
          .filter(Boolean).join(' · ');
        const params = {
          mood: routine.moodId,
          ...routine.sessionSettings,
          routineName: routine.name,
          ...(routine.cueStyle ? { cue: routine.cueStyle } : {}),
        };

        return (
          <View key={routine.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <Image
                accessible={false}
                source={mood.artwork}
                contentFit="cover"
                contentPosition={{ left: '50%', top: mood.cardPosition }}
                style={[styles.thumbnail, { backgroundColor: mood.backgroundColor }]}
              />
              <View style={styles.cardCopy}>
                <Text style={styles.name}>{routine.name}</Text>
                <Text style={styles.summary}>{summary}</Text>
              </View>
            </View>

            {removingId === routine.id ? (
              <View style={styles.removePanel}>
                <Text accessibilityLiveRegion="polite" style={styles.summary}>Remove this routine?</Text>
                <View style={styles.actions}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setRemovingId(undefined)}
                    style={styles.secondaryAction}>
                    <Text style={styles.actionLabel}>Keep routine</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Confirm removing ${routine.name}`}
                    onPress={() => {
                      onRemove(routine.id);
                      setRemovingId(undefined);
                    }}
                    style={styles.secondaryAction}>
                    <Text style={styles.removeLabel}>Remove routine</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={styles.actions}>
                <Link href={{ pathname: '/session', params }} asChild>
                  <Pressable accessibilityLabel={`Start ${routine.name}`} style={styles.startAction}>
                    <Text style={styles.actionLabel}>Start routine</Text>
                  </Pressable>
                </Link>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${routine.name}`}
                  onPress={() => setRemovingId(routine.id)}
                  style={styles.secondaryAction}>
                  <Text style={styles.removeLabel}>Remove</Text>
                </Pressable>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 22, marginHorizontal: 3, gap: 8 },
  title: { fontFamily: SwasFonts.display, color: SwasColors.ink, fontSize: 32 },
  card: {
    gap: 7,
    padding: 12,
    borderWidth: 1,
    borderColor: SwasColors.lavenderLine,
    borderRadius: 17,
    backgroundColor: SwasColors.cream,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  thumbnail: { width: 51, height: 51, borderRadius: 10 },
  cardCopy: { flex: 1, gap: 2 },
  name: { fontFamily: SwasFonts.display, fontSize: 25, color: SwasColors.ink },
  summary: { fontFamily: SwasFonts.body, fontSize: 13, color: SwasColors.ink },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  startAction: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 11,
    backgroundColor: SwasColors.paper,
  },
  secondaryAction: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderRadius: 9,
  },
  actionLabel: { fontFamily: SwasFonts.strong, color: SwasColors.plum, fontSize: 14 },
  removeLabel: { fontFamily: SwasFonts.strong, color: '#92264c', fontSize: 13 },
  removePanel: { gap: 3 },
});
