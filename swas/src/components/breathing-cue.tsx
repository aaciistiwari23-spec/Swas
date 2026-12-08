import { memo } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import type { CueStyleId } from '@/constants/cue-styles';

type Level = number | Animated.AnimatedInterpolation<number>;

type CueShape = {
  size: number;
  level: Level;
  stroke: string;
  fill: string;
  background: string;
};

type BreathingCueProps = CueShape & { cue: CueStyleId };

const PETAL_ANGLES = [0, 60, 120, 180, 240, 300];
const RIPPLES = [
  { diameter: 0.35, restingOpacity: 0.25, fullOpacity: 0.82, scale: 1.18 },
  { diameter: 0.54, restingOpacity: 0.38, fullOpacity: 0.66, scale: 1.28 },
  { diameter: 0.68, restingOpacity: 0.55, fullOpacity: 0.42, scale: 1.42 },
];
const LEAVES = [
  { x: 0.46, y: 0.11, length: 0.30, rotate: 38, swing: -26 },
  { x: 0.31, y: 0.21, length: 0.27, rotate: -54, swing: 32 },
  { x: 0.62, y: 0.39, length: 0.29, rotate: 82, swing: -21 },
  { x: 0.25, y: 0.48, length: 0.34, rotate: -85, swing: 29 },
  { x: 0.57, y: 0.56, length: 0.31, rotate: 97, swing: -25 },
];

function blend(level: Level, from: number, to: number) {
  return typeof level === 'number'
    ? from + level * (to - from)
    : level.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
}

function turn(level: Level, from: number, to: number) {
  return typeof level === 'number'
    ? `${from + level * (to - from)}deg`
    : level.interpolate({ inputRange: [0, 1], outputRange: [`${from}deg`, `${to}deg`] });
}

function disc(diameter: number) {
  return { width: diameter, height: diameter, borderRadius: diameter / 2 };
}

function Bloom({ size, level, stroke, fill, background }: CueShape) {
  const petalHeight = size * 0.53;
  const petalBorder = { borderColor: stroke };
  const movement = typeof level === 'number' ? 0 : level;

  return (
    <Animated.View
      testID="breath-flower"
      style={[styles.center, { width: size, height: size, transform: [{ scale: blend(movement, 0.82, 1) }] }]}
    >
      <View style={[styles.outline, styles.bloomRing, petalBorder, disc(size * 0.98)]} />
      {PETAL_ANGLES.map((angle) => (
        <View key={angle} style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${angle}deg` }] }]}>
          <View style={[styles.petal, styles.outline, petalBorder, { height: petalHeight }]}>
            <Animated.View
              testID={`breath-fill-${angle}`}
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: fill, transform: [{ translateY: blend(level, petalHeight, 0) }] },
              ]}
            />
          </View>
        </View>
      ))}
      <View style={[styles.outline, petalBorder, disc(size * 0.08), { backgroundColor: background }]} />
    </Animated.View>
  );
}

function Tide({ size, level, stroke, fill }: CueShape) {
  const width = size * 0.94;
  const height = size * 0.66;
  const movement = typeof level === 'number' ? 0.5 : level;

  return (
    <>
      <View style={[styles.outline, styles.tideFrame, { width: width + 14, height: height + 14, borderColor: stroke }]} />
      <View style={[styles.outline, styles.tideBasin, { width, height, borderColor: stroke }]}>
        <View style={[styles.tideHorizon, { backgroundColor: stroke }]} />
        <Animated.View
          testID="cue-motion"
          style={[
            styles.tideWater,
            {
              height,
              backgroundColor: fill,
              transform: [{ translateY: blend(level, height * 0.94, height * 0.06) }],
            },
          ]}
        >
          <Animated.View
            style={[
              styles.tideWave,
              {
                left: -width * 0.2,
                top: -height * 0.12,
                width: width * 0.82,
                height: height * 0.3,
                backgroundColor: fill,
                borderColor: stroke,
                transform: [{ translateX: blend(movement, -width * 0.05, width * 0.10) }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.tideWave,
              {
                left: width * 0.47,
                top: -height * 0.07,
                width: width * 0.73,
                height: height * 0.31,
                backgroundColor: fill,
                borderColor: stroke,
                transform: [{ translateX: blend(movement, width * 0.06, -width * 0.08) }],
              },
            ]}
          />
          <View style={[styles.tideBand, { top: '42%', borderColor: stroke }]} />
          <View style={[styles.tideBand, { top: '59%', opacity: 0.26, borderColor: stroke }]} />
        </Animated.View>
      </View>
    </>
  );
}

function Orbit({ size, level, stroke, fill }: CueShape) {
  const movement = typeof level === 'number' ? 0.5 : level;
  const track = {
    width: size * 0.81,
    height: size * 0.42,
    borderColor: stroke,
    borderRadius: size * 0.25,
  };

  return (
    <>
      <View style={[styles.outline, styles.orbitBoundary, disc(size * 0.86), { borderColor: stroke }]} />
      <Animated.View
        testID="cue-motion"
        style={[
          styles.outline,
          styles.orbitTrack,
          track,
          { transform: [{ rotate: turn(movement, -38, 26) }, { scale: blend(movement, 0.80, 1.05) }] },
        ]}
      >
        <View style={[styles.satellite, disc(size * 0.055), { backgroundColor: stroke }]} />
      </Animated.View>
      <Animated.View
        style={[
          styles.outline,
          styles.orbitTrack,
          track,
          { transform: [{ rotate: turn(movement, 53, 117) }, { scale: blend(movement, 0.85, 1) }] },
        ]}
      >
        <View style={[styles.satellite, styles.satelliteOpposite, disc(size * 0.04), { backgroundColor: stroke }]} />
      </Animated.View>
      <Animated.View style={[disc(size * 0.13), { backgroundColor: fill, opacity: blend(level, 0.26, 1) }]} />
      <View style={[styles.outline, styles.orbitCore, disc(size * 0.13), { borderColor: stroke }]} />
    </>
  );
}

function Ripple({ size, level, stroke, fill }: CueShape) {
  const movement = typeof level === 'number' ? 0.35 : level;

  return (
    <>
      {RIPPLES.map(({ diameter, restingOpacity, fullOpacity, scale }, index) => (
        <Animated.View
          key={diameter}
          testID={index === 2 ? 'cue-motion' : undefined}
          style={[
            styles.outline,
            styles.rippleRing,
            disc(size * diameter),
            {
              borderColor: stroke,
              opacity: blend(level, restingOpacity, fullOpacity),
              transform: [{ scale: blend(movement, 0.78, scale) }],
            },
          ]}
        />
      ))}
      <Animated.View
        style={[
          disc(size * 0.20),
          { backgroundColor: fill, opacity: blend(level, 0.18, 0.9), transform: [{ scale: blend(movement, 0.7, 1.4) }] },
        ]}
      />
    </>
  );
}

function Lantern({ size, level, stroke, fill }: CueShape) {
  const movement = typeof level === 'number' ? 0.5 : level;
  const width = size * 0.53;
  const height = size * 0.66;
  const cap = { width: width * 0.65, borderColor: stroke };

  return (
    <>
      <Animated.View
        testID="cue-motion"
        style={[
          styles.lanternAura,
          disc(size * 0.68),
          {
            backgroundColor: fill,
            opacity: blend(level, 0.13, 0.39),
            transform: [{ scale: blend(movement, 0.75, 1.42) }],
          },
        ]}
      />
      <View style={[styles.outline, styles.lanternBody, { width, height, borderColor: stroke }]}>
        <View style={[styles.lanternCap, cap]} />
        <View style={[styles.lanternCap, styles.lanternBase, cap]} />
        <View style={[styles.outline, styles.lanternRib, { borderColor: stroke }]} />
        <Animated.View
          style={[
            styles.lanternFlame,
            {
              width: width * 0.48,
              height: height * 0.62,
              backgroundColor: fill,
              opacity: blend(level, 0.18, 1),
              transform: [{ scaleX: blend(movement, 0.55, 1.25) }, { scaleY: blend(movement, 0.52, 1.24) }],
            },
          ]}
        />
      </View>
    </>
  );
}

function Canopy({ size, level, stroke, fill }: CueShape) {
  const movement = typeof level === 'number' ? 0.55 : level;

  return (
    <>
      <View style={[styles.canopyTrunk, { height: size * 0.79, backgroundColor: stroke }]} />
      {LEAVES.map(({ x, y, length, rotate, swing }, index) => (
        <Animated.View
          key={y}
          testID={index === 0 ? 'cue-motion' : undefined}
          style={[
            styles.leafStem,
            {
              left: x * size,
              top: y * size,
              width: size * 0.19,
              height: size * length,
              transform: [{ rotate: turn(movement, rotate, rotate + swing) }, { scale: blend(movement, 0.69, 1.07) }],
            },
          ]}
        >
          <View style={[StyleSheet.absoluteFill, styles.outline, styles.leaf, { borderColor: stroke }]} />
          <Animated.View
            style={[StyleSheet.absoluteFill, styles.leaf, { backgroundColor: fill, opacity: blend(level, 0.16, 1) }]}
          />
        </Animated.View>
      ))}
    </>
  );
}

const shapes = { bloom: Bloom, tide: Tide, orbit: Orbit, ripple: Ripple, lantern: Lantern, canopy: Canopy };

const BreathingCue = memo(function BreathingCue({ cue, ...shape }: BreathingCueProps) {
  const Shape = shapes[cue];

  return (
    <View accessible={false} aria-hidden testID={`breath-cue-${cue}`} style={[styles.center, { width: shape.size, height: shape.size }]}>
      <Shape {...shape} />
    </View>
  );
});

export default BreathingCue;

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  outline: { borderWidth: 1.3 },
  bloomRing: { position: 'absolute', opacity: 0.42 },
  petal: {
    position: 'absolute',
    top: '3%',
    left: '32%',
    width: '36%',
    overflow: 'hidden',
    borderRadius: '50%',
    backgroundColor: 'rgba(30, 21, 40, 0.17)',
  },
  tideFrame: { position: 'absolute', borderRadius: '50%', opacity: 0.34 },
  tideBasin: { overflow: 'hidden', borderRadius: '50%', backgroundColor: 'rgba(14, 24, 33, 0.18)' },
  tideHorizon: { position: 'absolute', left: '8%', right: '8%', top: '57%', height: 1, opacity: 0.27 },
  tideWater: { position: 'absolute', top: 0, left: 0, right: 0 },
  tideWave: { position: 'absolute', borderRadius: '50%', borderTopWidth: 1 },
  tideBand: { position: 'absolute', left: '12%', right: '8%', height: '11%', borderRadius: '50%', borderTopWidth: 1, opacity: 0.53 },
  orbitBoundary: { position: 'absolute', opacity: 0.25 },
  orbitTrack: { position: 'absolute' },
  satellite: { position: 'absolute', left: '-2.5%', top: '43%' },
  satelliteOpposite: { left: 'auto', right: '-2%', top: '46%' },
  orbitCore: { position: 'absolute' },
  rippleRing: { position: 'absolute' },
  lanternAura: { position: 'absolute' },
  lanternBody: { alignItems: 'center', justifyContent: 'center', borderRadius: '46%', backgroundColor: 'rgba(25, 18, 28, 0.28)' },
  lanternCap: { position: 'absolute', top: '0%', height: 8, borderWidth: 1, borderRadius: 4 },
  lanternBase: { top: 'auto', bottom: '0%' },
  lanternRib: { position: 'absolute', height: '98%', width: '54%', borderRadius: '48%', opacity: 0.54 },
  lanternFlame: { borderTopLeftRadius: '68%', borderTopRightRadius: '68%', borderBottomLeftRadius: '38%', borderBottomRightRadius: '38%' },
  canopyTrunk: { position: 'absolute', width: 1.3, opacity: 0.7, borderRadius: 2, transform: [{ rotate: '-8deg' }] },
  leafStem: { position: 'absolute' },
  leaf: { borderTopLeftRadius: '69%', borderTopRightRadius: '23%', borderBottomLeftRadius: '26%', borderBottomRightRadius: '72%' },
});
