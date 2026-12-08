import { Image } from 'expo-image';
import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import type { Mood } from '@/constants/moods';

const windEasing = Easing.inOut(Easing.sin);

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
      <View style={[StyleSheet.absoluteFill, { backgroundColor: mood.scrim }]} />
    </View>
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
});
