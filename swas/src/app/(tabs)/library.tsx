import { Link, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FeaturedPracticeCard, getPracticeFormat, PracticeLibraryCard } from '@/components/practice-library-cards';
import { useWebRadioGroup } from '@/components/today-radio-group';
import { getMood } from '@/constants/moods';
import { getPractice, PRACTICES, type Practice, type PracticeGoal } from '@/constants/practices';
import { SwasColors, SwasFonts } from '@/constants/swas-theme';
import { useHydrated } from '@/hooks/use-hydrated';
import { useSwas } from '@/state/swas-store';

type Filter = PracticeGoal | 'all' | 'breathing' | 'mindfulness' | 'voice' | 'favorites';

const filters: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'mindfulness', label: 'Meditation' },
  { id: 'voice', label: 'Voice guided' },
  { id: 'breathing', label: 'Breathing' },
  { id: 'rest', label: 'Rest' },
  { id: 'reset', label: 'Reset' },
  { id: 'focus', label: 'Focus' },
  { id: 'favorites', label: 'Favorites' },
];

const filterIds = filters.map(({ id }) => id);
const featuredPractice = getPractice('mindfulness-of-the-breath') ?? PRACTICES[0];
const practiceOrder = { 'Voice guided': 0, 'Quiet timer': 1, 'Self-guided': 2, Breathing: 3 };

function matchesQuery(practice: Practice, queryWords: string[]) {
  const mood = getMood(practice.mood).name;
  const category = practice.kind === 'mindfulness' ? 'meditation mindfulness' : 'breathing breathwork pranayama';
  const guide = practice.kind === 'mindfulness' && practice.recording ? `spoken recorded ${practice.recording.narrator}` : '';
  const searchText = [practice.title, practice.description, category, getPracticeFormat(practice), guide, practice.goal, mood]
    .join(' ')
    .toLowerCase();
  return queryWords.every((word) => searchText.includes(word));
}

function matchesFilter(practice: Practice, filter: Filter, favorites: string[]) {
  if (filter === 'all') return true;
  if (filter === 'favorites') return favorites.includes(practice.id);
  if (filter === 'voice') return getPracticeFormat(practice) === 'Voice guided';
  return practice.kind === filter || practice.goal === filter;
}

export default function PracticeLibraryScreen() {
  const focused = useIsFocused();
  const { ready, favorites, toggleFavorite } = useSwas();
  const { width, fontScale } = useWindowDimensions();
  const hydrated = useHydrated();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const filterRadio = useWebRadioGroup(filterIds, filter, setFilter);

  const queryWords = query.toLowerCase().split(/[\s-]+/).filter(Boolean);
  const featured = filter === 'all' && queryWords.length === 0 ? featuredPractice : undefined;
  const loadingFavorites = !ready && filter === 'favorites';
  const emptyFavorites = filter === 'favorites' && favorites.length === 0;
  const wide = hydrated && width >= 790 && fontScale < 1.5;
  const visiblePractices = PRACTICES.filter((practice) => (
    practice !== featured && matchesFilter(practice, filter, favorites) && matchesQuery(practice, queryWords)
  ));
  if (filter === 'mindfulness') {
    visiblePractices.sort((a, b) => practiceOrder[getPracticeFormat(a)] - practiceOrder[getPracticeFormat(b)]);
  }

  const resetSearch = () => {
    setQuery('');
    setFilter('all');
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.screen, Platform.OS === 'web' && !focused && styles.inactive]}>
      <StatusBar style="dark" />
      <ScrollView
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <Text accessibilityRole="header" style={styles.heading}>Practice library</Text>

          {featured && (
            <FeaturedPracticeCard
              practice={featured}
              artwork={require('@/assets/moods/meditation.jpg')}
              favorite={favorites.includes(featured.id)}
              favoritesReady={ready}
              onToggleFavorite={toggleFavorite}
            />
          )}

          <View style={styles.searchTools}>
            <View style={styles.searchField}>
              <View aria-hidden style={styles.searchIcon}>
                <View style={styles.searchLens} />
                <View style={styles.searchHandle} />
              </View>
              <TextInput
                accessibilityLabel="Search practices"
                autoCapitalize="none"
                placeholder="Search practices"
                placeholderTextColor="#6f5875"
                returnKeyType="search"
                value={query}
                onChangeText={setQuery}
                style={styles.searchInput}
              />
              {query.length > 0 && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                  onPress={() => setQuery('')}
                  style={styles.searchClear}>
                  <Text aria-hidden style={styles.searchClearIcon}>×</Text>
                </Pressable>
              )}
            </View>

            <View role="radiogroup" accessibilityLabel="Filter practices" style={styles.filters}>
              {filters.map(({ id, label }, index) => (
                <Pressable
                  key={id}
                  {...filterRadio(index)}
                  accessibilityRole="radio"
                  accessibilityLabel={label}
                  aria-checked={filter === id}
                  onPress={() => setFilter(id)}
                  style={[styles.filter, filter === id && styles.filterSelected]}>
                  <Text style={[styles.filterLabel, filter === id && styles.filterLabelSelected]}>
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.results}>
            {loadingFavorites && (
              <Text accessibilityLiveRegion="polite" style={styles.supportText}>
                Loading favorites…
              </Text>
            )}

            {!loadingFavorites && visiblePractices.length === 0 && (
              <View style={styles.empty}>
                <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.emptyTitle}>
                  {emptyFavorites ? 'No favorites yet' : 'No matching practices'}
                </Text>
                <Text style={styles.supportText}>
                  {emptyFavorites
                    ? 'Tap the heart beside a practice to save it here.'
                    : 'Try a different search or choose another filter.'}
                </Text>
                <Pressable accessibilityRole="button" onPress={resetSearch} style={styles.resetButton}>
                  <Text style={styles.resetLabel}>
                    {emptyFavorites ? 'Browse practices' : 'Clear search and filters'}
                  </Text>
                </Pressable>
              </View>
            )}

            {!loadingFavorites && visiblePractices.length > 0 && (
              <>
                <View style={styles.resultsHeader}>
                  <Text accessibilityRole="header" style={styles.resultsTitle}>
                    {filter === 'favorites' ? 'Favorites' : 'Practices'}
                  </Text>
                  <Text accessibilityLiveRegion="polite" style={styles.supportText}>
                    {`${visiblePractices.length} ${visiblePractices.length === 1 ? 'practice' : 'practices'}`}
                  </Text>
                </View>
                <View style={[styles.practiceList, wide && styles.practiceGrid]}>
                  {visiblePractices.map((practice) => (
                    <View key={practice.id} style={wide && styles.gridItem}>
                      <PracticeLibraryCard
                        practice={practice}
                        favorite={favorites.includes(practice.id)}
                        favoritesReady={ready}
                        onToggleFavorite={toggleFavorite}
                      />
                    </View>
                  ))}
                </View>
              </>
            )}
          </View>
          <Link href="/audio-credits" style={styles.creditsLink}>Audio credits</Link>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: SwasColors.paper },
  inactive: { display: 'none' },
  scrollContent: {
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 26,
  },
  content: { width: '100%', maxWidth: 850, gap: 20 },
  creditsLink: {
    alignSelf: 'flex-start',
    color: SwasColors.plum,
    paddingVertical: 12,
    fontFamily: SwasFonts.strong,
    fontSize: 15,
    textDecorationLine: 'underline',
  },
  heading: {
    fontFamily: SwasFonts.display,
    fontSize: 52,
    lineHeight: 54,
    color: SwasColors.ink,
  },
  searchTools: { gap: 9 },
  searchField: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 49,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: SwasColors.lavenderLine,
    backgroundColor: SwasColors.cream,
    paddingLeft: 13,
  },
  searchIcon: { width: 21, height: 21 },
  searchLens: {
    position: 'absolute',
    width: 13,
    height: 13,
    left: 1,
    top: 2,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: SwasColors.plum,
  },
  searchHandle: {
    position: 'absolute',
    width: 7,
    height: 1.5,
    left: 11,
    top: 14,
    borderRadius: 1,
    backgroundColor: SwasColors.plum,
    transform: [{ rotate: '45deg' }],
  },
  searchInput: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 7,
    paddingLeft: 6,
    paddingRight: 10,
    fontFamily: SwasFonts.body,
    fontSize: 16,
    color: SwasColors.ink,
  },
  searchClear: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  searchClearIcon: { fontSize: 24, color: SwasColors.plum },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filter: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 22,
    borderColor: SwasColors.lavenderLine,
    backgroundColor: SwasColors.cream,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  filterSelected: { backgroundColor: SwasColors.plum, borderColor: SwasColors.plum },
  filterLabel: { fontFamily: SwasFonts.strong, fontSize: 13, color: SwasColors.plum },
  filterLabelSelected: { color: SwasColors.cream },
  results: { gap: 10 },
  resultsHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 6,
  },
  resultsTitle: { fontFamily: SwasFonts.display, fontSize: 32, color: SwasColors.ink },
  supportText: { fontFamily: SwasFonts.body, fontSize: 14, lineHeight: 20, color: SwasColors.ink },
  practiceList: { gap: 10 },
  practiceGrid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch' },
  gridItem: { flexBasis: '47%', flexGrow: 1 },
  empty: {
    alignItems: 'flex-start',
    gap: 7,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: SwasColors.lavenderLine,
    backgroundColor: SwasColors.cream,
    padding: 17,
  },
  emptyTitle: { fontFamily: SwasFonts.display, fontSize: 32, color: SwasColors.ink },
  resetButton: { justifyContent: 'center', minHeight: 44 },
  resetLabel: { fontFamily: SwasFonts.strong, color: SwasColors.plum, textDecorationLine: 'underline' },
});
