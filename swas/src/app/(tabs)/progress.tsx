import { Link, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SwasColors, SwasFonts } from '@/constants/swas-theme';
import { type CompletedSession, useSwas } from '@/state/swas-store';

const weekdayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
const dateFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const historyBatchSize = 10;

function dateKey(date: Date) {
  return [date.getFullYear(), date.getMonth(), date.getDate()].join('-');
}

function getSummary(sessions: CompletedSession[]) {
  const now = new Date();
  const secondsByDay = new Map<string, number>();
  let totalSeconds = 0;

  for (const session of sessions) {
    totalSeconds += session.durationSeconds;
    const key = dateKey(new Date(session.completedAt));
    secondsByDay.set(key, (secondsByDay.get(key) ?? 0) + session.durationSeconds);
  }

  const week = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(now);
    day.setDate(day.getDate() - (6 - index));
    const key = dateKey(day);
    return { key, day, seconds: secondsByDay.get(key) ?? 0 };
  });

  // An unfinished today does not break a streak that ran through yesterday.
  const cursor = new Date(now);
  if (!secondsByDay.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (secondsByDay.has(dateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return { totalSeconds, streak, week };
}

function formatTime(seconds: number) {
  if (seconds === 0) return '0 minutes';
  if (seconds < 60) return `${Math.round(seconds)} sec`;
  const minutes = Math.round(seconds / 60);
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
}

function WeekChart({ days }: { days: ReturnType<typeof getSummary>['week'] }) {
  const [scale] = useState(() => new Animated.Value(1));
  const [reduceMotion, setReduceMotion] = useState(true);
  const maxSeconds = Math.max(60, ...days.map(({ seconds }) => seconds));
  const activity = days.map(({ seconds }) => seconds).join(',');

  useEffect(() => {
    let active = true;
    let eventReceived = false;
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      eventReceived = true;
      setReduceMotion(enabled);
    });
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => { if (active && !eventReceived) setReduceMotion(enabled); })
      .catch(() => undefined);
    return () => {
      active = false;
      listener.remove();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      scale.setValue(1);
      return;
    }
    scale.setValue(0.08);
    const animation = Animated.timing(scale, {
      toValue: 1,
      duration: 460,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [activity, reduceMotion, scale]);

  return (
    <View style={styles.chart}>
      {days.map(({ key, day, seconds }, index) => (
        <View
          key={key}
          accessible
          accessibilityLabel={`${dateFormat.format(day)}, ${formatTime(seconds)}`}
          style={styles.chartColumn}>
          <View aria-hidden style={styles.barTrack}>
            {seconds > 0 ? (
              <Animated.View style={[
                styles.bar,
                index === days.length - 1 && styles.todayBar,
                { height: Math.max(8, (seconds / maxSeconds) * 76), transform: [{ scaleY: scale }] },
              ]} />
            ) : <View style={styles.emptyBar} />}
          </View>
          <Text style={styles.chartDay}>{weekdayFormat.format(day)}</Text>
        </View>
      ))}
    </View>
  );
}

export default function ProgressScreen() {
  const focused = useIsFocused();
  const { sessions, ready, storageIssue, clearSessionHistory } = useSwas();
  const [shown, setShown] = useState(historyBatchSize);
  const [confirm, setConfirm] = useState(false);
  const { totalSeconds, streak, week } = getSummary(sessions);

  const clear = () => {
    clearSessionHistory();
    setShown(historyBatchSize);
    setConfirm(false);
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.screen, Platform.OS === 'web' && !focused && styles.inactive]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.page}>
          <Text accessibilityRole="header" style={styles.title}>Your progress</Text>
          <Text style={styles.description}>A record of completed practices on this device.</Text>
          {storageIssue && (
            <Text accessibilityLiveRegion="polite" style={styles.warning}>
              Device storage is unavailable. Progress may be lost when you close Swas.
            </Text>
          )}

          {!ready ? (
            <Text accessibilityLiveRegion="polite" style={styles.description}>Loading progress…</Text>
          ) : (
            <>
              <View style={styles.stats}>
                {[
                  { label: 'Sessions', value: sessions.length },
                  { label: 'Minutes practiced', value: Math.round(totalSeconds / 60) },
                  { label: 'Day streak', value: streak },
                ].map(({ label, value }) => (
                  <View key={label} style={styles.stat}>
                    <Text style={styles.value}>{value}</Text>
                    <Text style={styles.statLabel}>{label}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.paperCard}>
                <Text accessibilityRole="header" style={styles.sectionTitle}>Last 7 days</Text>
                <WeekChart days={week} />
              </View>

              <View style={styles.history}>
                <Text accessibilityRole="header" style={styles.sectionTitle}>Recent sessions</Text>
                {sessions.length === 0 ? (
                  <View style={styles.paperCard}>
                    <Text style={styles.description}>Your first completed practice will appear here.</Text>
                    <Link href="/library" asChild>
                      <Pressable style={styles.inlineAction}>
                        <Text style={styles.inlineLabel}>Find a practice</Text>
                      </Pressable>
                    </Link>
                  </View>
                ) : (
                  <>
                    <View style={styles.paperCard}>
                      {sessions.slice(0, shown).map((session, index) => (
                        <View key={session.id} style={[styles.historyRow, index > 0 && styles.divider]}>
                          <View style={styles.historyCopy}>
                            <Text style={styles.historyTitle}>{session.title}</Text>
                            <Text style={styles.description}>
                              {dateFormat.format(new Date(session.completedAt))}
                            </Text>
                          </View>
                          <Text style={styles.description}>{formatTime(session.durationSeconds)}</Text>
                        </View>
                      ))}
                    </View>
                    {shown < sessions.length && (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => setShown((count) => count + historyBatchSize)}
                        style={styles.inlineAction}>
                        <Text style={styles.inlineLabel}>Show more sessions</Text>
                      </Pressable>
                    )}
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setConfirm(true)}
                      style={styles.inlineAction}>
                      <Text style={styles.clearLabel}>Clear session history</Text>
                    </Pressable>
                  </>
                )}
              </View>
            </>
          )}
        </View>
      </ScrollView>
      <Modal visible={confirm} animationType="none" transparent onRequestClose={() => setConfirm(false)}>
        <View style={styles.modalBackdrop}>
          <View accessibilityViewIsModal style={[styles.paperCard, styles.modal]}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Clear session history?</Text>
            <Text style={styles.description}>Your completed sessions will be removed from this device.</Text>
            <View style={styles.modalActions}>
              <Pressable accessibilityRole="button" onPress={() => setConfirm(false)} style={styles.inlineAction}>
                <Text style={styles.inlineLabel}>Cancel</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={clear} style={styles.inlineAction}>
                <Text style={styles.clearLabel}>Clear history</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: SwasColors.paper },
  inactive: { display: 'none' },
  scroll: { alignItems: 'center', paddingHorizontal: 18, paddingTop: 26, paddingBottom: 30 },
  page: { width: '100%', maxWidth: 798, gap: 16 },
  title: { fontFamily: SwasFonts.display, fontSize: 45, color: SwasColors.ink },
  description: { fontFamily: SwasFonts.body, fontSize: 15, color: '#65506b', flexShrink: 1 },
  warning: { fontFamily: SwasFonts.strong, color: '#8d2b50', fontSize: 14 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stat: {
    flexGrow: 1, flexBasis: 90, alignItems: 'center', justifyContent: 'center',
    gap: 4, paddingHorizontal: 7, paddingVertical: 14, backgroundColor: SwasColors.cream,
    borderRadius: 16, borderWidth: 1, borderColor: SwasColors.lavenderLine,
  },
  value: { fontFamily: SwasFonts.display, fontSize: 33, color: SwasColors.deepPlum },
  statLabel: { fontFamily: SwasFonts.strong, color: SwasColors.ink, fontSize: 12, textAlign: 'center' },
  paperCard: {
    borderWidth: 1, borderColor: SwasColors.lavenderLine, borderRadius: 18,
    backgroundColor: SwasColors.cream, padding: 16,
  },
  sectionTitle: { fontFamily: SwasFonts.display, fontSize: 30, color: SwasColors.deepPlum },
  chart: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, gap: 3 },
  chartColumn: { flex: 1, alignItems: 'center', gap: 9, minWidth: 0 },
  barTrack: { height: 78, width: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  bar: {
    width: '68%', maxWidth: 32, borderRadius: 8, backgroundColor: '#a873b0',
    transformOrigin: '50% 100%',
  },
  todayBar: { backgroundColor: SwasColors.plum },
  emptyBar: { height: 4, width: '68%', maxWidth: 32, borderRadius: 2, backgroundColor: '#e3d2e6' },
  chartDay: { fontFamily: SwasFonts.body, fontSize: 12, color: '#65506b', textAlign: 'center' },
  history: { gap: 10 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  historyCopy: { flex: 1, gap: 3 },
  historyTitle: { fontFamily: SwasFonts.strong, fontSize: 16, color: SwasColors.ink },
  divider: { borderTopWidth: 1, borderTopColor: SwasColors.lavenderLine },
  inlineAction: { alignSelf: 'flex-start', justifyContent: 'center', minHeight: 44 },
  inlineLabel: { color: SwasColors.plum, fontFamily: SwasFonts.strong, fontSize: 14, textDecorationLine: 'underline' },
  clearLabel: { color: '#882d4d', fontFamily: SwasFonts.strong, fontSize: 14, textDecorationLine: 'underline' },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#26163299' },
  modal: { width: '100%', maxWidth: 390, gap: 10, padding: 22 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 20, flexWrap: 'wrap' },
});
