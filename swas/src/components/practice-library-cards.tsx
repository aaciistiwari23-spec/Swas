import { Image, type ImageProps } from 'expo-image';
import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { getMood } from '@/constants/moods';
import type { Practice } from '@/constants/practices';
import { SwasColors, SwasFonts } from '@/constants/swas-theme';

function practiceHref(practice: Practice): Href {
  if (practice.kind === 'breathing') {
    return {
      pathname: '/session',
      params: { ...practice.settings, mood: practice.mood, practiceId: practice.id },
    };
  }

  return { pathname: '/practice', params: { practiceId: practice.id } };
}

export function getPracticeFormat(practice: Practice) {
  if (practice.kind === 'breathing') return 'Breathing';
  if (practice.quiet || (!practice.recording && !practice.steps.length)) return 'Quiet timer';
  return practice.recording ? 'Voice guided' : 'Self-guided';
}

function practiceDetails(practice: Practice) {
  const format = getPracticeFormat(practice);
  return format === 'Quiet timer' ? `${format} · Custom length` : `${format} · ${practice.durationMinutes} min`;
}

function practiceNarrator(practice: Practice) {
  return practice.kind === 'mindfulness' && !practice.quiet ? practice.recording?.narrator : undefined;
}

const featuredActions = {
  Breathing: 'Open practice',
  'Voice guided': 'Open voice guide',
  'Quiet timer': 'Set your timer',
  'Self-guided': 'View setup',
} as const;

type PracticeCardProps = {
  practice: Practice;
  favorite: boolean;
  favoritesReady: boolean;
  onToggleFavorite: (id: string) => void;
};

function FavoriteButton({
  practice,
  favorite,
  favoritesReady,
  onToggleFavorite,
  overArtwork = false,
}: PracticeCardProps & { overArtwork?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={favorite
        ? `Remove ${practice.title} from favorites`
        : `Add ${practice.title} to favorites`}
      disabled={!favoritesReady}
      onPress={() => onToggleFavorite(practice.id)}
      style={({ pressed }) => [
        styles.favoriteButton,
        overArtwork ? styles.favoriteOnArtwork : styles.favoriteOnCard,
        pressed && styles.pressed,
      ]}>
      <Text
        aria-hidden
        style={[styles.favoriteIcon, overArtwork && styles.favoriteIconOnArtwork]}>
        {favorite ? '♥' : '♡'}
      </Text>
    </Pressable>
  );
}

export function FeaturedPracticeCard({
  artwork,
  ...props
}: PracticeCardProps & { artwork: ImageProps['source'] }) {
  const { practice } = props;
  const mood = getMood(practice.mood);
  const format = getPracticeFormat(practice);
  const narrator = practiceNarrator(practice);

  return (
    <View style={[styles.featured, { backgroundColor: mood.backgroundColor }]}>
      <Link href={practiceHref(practice)} asChild>
        <Pressable
          accessibilityLabel={`${featuredActions[format]}, ${practice.title}, ${practiceDetails(practice)}${narrator ? `, with ${narrator}` : ''}`}
          style={styles.featuredLink}>
          <Image
            accessible={false}
            source={artwork}
            contentFit="cover"
            contentPosition={{ left: '50%', top: '76%' }}
            style={StyleSheet.absoluteFill}
          />
          <View style={[StyleSheet.absoluteFill, styles.featuredScrim]} />
          <View style={styles.featuredCopy}>
            <Text style={styles.featuredMeta}>{practiceDetails(practice)}</Text>
            <Text style={styles.featuredTitle}>{practice.title}</Text>
            <Text style={styles.featuredDescription}>{practice.description}</Text>
            {narrator && <Text style={styles.featuredNarrator}>{`With ${narrator}`}</Text>}
            <View style={styles.featuredAction}>
              <Text style={styles.featuredActionLabel}>{featuredActions[format]}</Text>
              <Text aria-hidden style={styles.featuredArrow}>→</Text>
            </View>
          </View>
        </Pressable>
      </Link>
      <FavoriteButton {...props} overArtwork />
    </View>
  );
}

export function PracticeLibraryCard(props: PracticeCardProps) {
  const { practice } = props;
  const mood = getMood(practice.mood);
  const narrator = practiceNarrator(practice);

  return (
    <View style={styles.card}>
      <Link href={practiceHref(practice)} asChild>
        <Pressable
          accessibilityLabel={`${practice.title}, ${practiceDetails(practice)}${narrator ? `, with ${narrator}` : ''}`}
          style={styles.cardLink}>
          <Image
            accessible={false}
            source={mood.artwork}
            contentFit="cover"
            contentPosition={{ left: '50%', top: mood.cardPosition }}
            style={[styles.thumbnail, { backgroundColor: mood.backgroundColor }]}
          />
          <View style={styles.cardCopy}>
            <Text style={styles.cardMeta}>{practiceDetails(practice)}</Text>
            <Text style={styles.cardTitle}>{practice.title}</Text>
            <Text style={styles.cardDescription}>{practice.description}</Text>
            {narrator && <Text style={styles.cardNarrator}>{`With ${narrator}`}</Text>}
          </View>
        </Pressable>
      </Link>
      <FavoriteButton {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  featured: {
    minHeight: 244,
    borderRadius: 26,
  },
  featuredLink: {
    flex: 1,
    justifyContent: 'flex-end',
    minHeight: 244,
    borderRadius: 26,
    overflow: 'hidden',
    padding: 22,
  },
  featuredScrim: {
    backgroundColor: 'rgba(29, 16, 33, 0.55)',
  },
  featuredCopy: {
    alignItems: 'flex-start',
    gap: 7,
    maxWidth: 355,
    paddingTop: 31,
  },
  featuredMeta: {
    fontFamily: SwasFonts.strong,
    fontSize: 13,
    color: SwasColors.cream,
  },
  featuredTitle: {
    fontFamily: SwasFonts.display,
    fontSize: 50,
    lineHeight: 51,
    color: SwasColors.cream,
  },
  featuredDescription: {
    fontFamily: SwasFonts.body,
    fontSize: 15,
    lineHeight: 21,
    color: SwasColors.cream,
  },
  featuredNarrator: { fontFamily: SwasFonts.strong, fontSize: 13, color: SwasColors.cream },
  featuredAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 42,
    marginTop: 6,
    borderRadius: 22,
    backgroundColor: SwasColors.cream,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  featuredActionLabel: {
    flexShrink: 1,
    fontFamily: SwasFonts.strong,
    fontSize: 14,
    color: SwasColors.deepPlum,
  },
  featuredArrow: {
    color: SwasColors.deepPlum,
    fontSize: 16,
  },
  card: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: 119,
    borderColor: SwasColors.lavenderLine,
    borderWidth: 1,
    borderRadius: 19,
    backgroundColor: SwasColors.cream,
  },
  cardLink: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 19,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 2,
  },
  thumbnail: {
    alignSelf: 'stretch',
    width: 69,
    minHeight: 83,
    borderRadius: 11,
  },
  cardCopy: {
    flex: 1,
    gap: 3,
    paddingVertical: 2,
  },
  cardMeta: {
    fontFamily: SwasFonts.strong,
    fontSize: 11,
    color: SwasColors.plum,
  },
  cardTitle: {
    fontFamily: SwasFonts.display,
    fontSize: 28,
    lineHeight: 29,
    color: SwasColors.ink,
  },
  cardDescription: {
    fontFamily: SwasFonts.body,
    fontSize: 13,
    lineHeight: 18,
    color: SwasColors.ink,
  },
  cardNarrator: { fontFamily: SwasFonts.strong, fontSize: 12, color: SwasColors.plum },
  favoriteButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44,
    minHeight: 44,
    borderRadius: 22,
  },
  favoriteOnArtwork: {
    position: 'absolute',
    top: 13,
    right: 13,
    backgroundColor: SwasColors.deepPlum,
  },
  favoriteOnCard: {
    alignSelf: 'flex-start',
    marginTop: 5,
    marginRight: 3,
  },
  favoriteIcon: {
    fontSize: 24,
    lineHeight: 29,
    color: SwasColors.plum,
  },
  favoriteIconOnArtwork: { color: SwasColors.cream },
  pressed: { opacity: 0.82 },
});
