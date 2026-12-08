import { Image } from 'expo-image';
import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';

import type { Mood, MoodId } from '@/constants/moods';

const windEasing = Easing.inOut(Easing.sin);

function gradient(backgroundImage: string): ViewStyle {
  return Platform.OS === 'web'
    ? { backgroundImage } as ViewStyle
    : { experimental_backgroundImage: backgroundImage };
}

export default function MoodAtmosphere({ mood, motionEnabled }: { mood: Mood; motionEnabled: boolean }) {
  const { width, height } = useWindowDimensions();
  const [sway] = useState(() => new Animated.Value(0));
  const angle = useMemo(
    () => sway.interpolate({ inputRange: [-1, 1], outputRange: ['-4.5deg', '4.5deg'] }),
    [sway],
  );

  useEffect(() => {
    if (!motionEnabled) return;

    const bend = (toValue: number, duration: number) => Animated.timing(sway, {
      toValue,
      duration,
      easing: windEasing,
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    });

    const breeze = Animated.loop(Animated.sequence([
      bend(0.78, 4_800),
      bend(-0.64, 5_700),
      bend(0.42, 3_900),
      bend(0, 3_400),
    ]));
    breeze.start();

    return () => {
      breeze.stop();
      sway.setValue(0);
    };
  }, [motionEnabled, sway]);

  const sprigWidth = Math.min(266, width * 0.43, height * 0.29);
  const edge = mood.id === 'reset' ? 'right' : 'left';

  return (
    <View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.scene, { backgroundColor: mood.backgroundColor }]}
    >
      <Image source={mood.artwork} contentFit="cover" style={StyleSheet.absoluteFill} />
      {mood.foreground !== null ? (
        <Animated.View
          testID="mood-breeze"
          style={[
            styles.sprig,
            {
              [edge]: -sprigWidth * 0.17,
              width: sprigWidth,
              height: sprigWidth * 1.46,
              transform: [{ rotate: motionEnabled ? angle : '0deg' }],
            },
          ]}
        >
          <Image source={mood.foreground} contentFit="contain" style={StyleSheet.absoluteFill} />
        </Animated.View>
      ) : (
        motionEnabled && <LandscapeMotion mood={mood.id} sway={sway} />
      )}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: mood.scrim }]} />
    </View>
  );
}

function LandscapeMotion({ mood, sway }: {
  mood: MoodId;
  sway: Animated.Value;
}) {
  if (mood === 'rise') {
    const opacity = sway.interpolate({ inputRange: [-1, 1], outputRange: [0.12, 0.42] });
    const scale = sway.interpolate({ inputRange: [-1, 1], outputRange: [0.82, 1.24] });
    return (
      <Animated.View testID="mood-breeze" style={[styles.dawn, { opacity, transform: [{ scale }] }]}>
        <View style={styles.dawnInner} />
      </Animated.View>
    );
  }

  if (mood === 'ground') {
    const translateX = sway.interpolate({ inputRange: [-1, 1], outputRange: [-26, 26] });
    const opacity = sway.interpolate({ inputRange: [-1, 1], outputRange: [0.24, 0.54] });
    return (
      <Animated.View testID="mood-breeze" style={[styles.mist, { opacity, transform: [{ translateX }] }]}>
        <View style={styles.mistInner} />
      </Animated.View>
    );
  }

  if (mood !== 'drift') return null;

  const translateX = sway.interpolate({ inputRange: [-1, 1], outputRange: [-16, 16] });
  const translateY = sway.interpolate({ inputRange: [-1, 1], outputRange: [7, -7] });
  const opacity = sway.interpolate({ inputRange: [-1, 1], outputRange: [0.16, 0.53] });
  return (
    <Animated.View testID="mood-breeze" style={[styles.tide, { opacity, transform: [{ translateX }, { translateY }] }]}>
      <View style={styles.tideStreak} />
      <View style={[styles.tideStreak, styles.tideStreakLower]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scene: {
    overflow: 'hidden',
    pointerEvents: 'none',
  },
  sprig: {
    position: 'absolute',
    bottom: -15,
    opacity: 0.88,
    transformOrigin: '50% 100%',
  },
  dawn: {
    position: 'absolute',
    right: '12%',
    bottom: '38%',
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    ...gradient('radial-gradient(circle, rgba(255, 200, 151, 0.60), rgba(255, 153, 118, 0))'),
  },
  dawnInner: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(251, 192, 130, 0.06)',
  },
  mist: {
    position: 'absolute',
    width: '48%',
    right: '8%',
    height: 44,
    bottom: '35%',
    justifyContent: 'center',
    ...gradient('radial-gradient(ellipse, rgba(221, 222, 179, 0.20), rgba(221, 222, 179, 0))'),
  },
  mistInner: {
    width: '80%',
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(220, 224, 195, 0.035)',
  },
  tide: {
    position: 'absolute',
    right: '9%',
    width: '43%',
    bottom: '24%',
    alignItems: 'center',
    gap: 8,
  },
  tideStreak: {
    width: '100%',
    height: 3,
    borderRadius: 2,
    ...gradient('radial-gradient(ellipse, rgba(186, 228, 231, 0.58), rgba(186, 228, 231, 0))'),
  },
  tideStreakLower: { width: '63%', alignSelf: 'flex-start' },
});
