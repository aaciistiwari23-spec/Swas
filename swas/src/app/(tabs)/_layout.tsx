import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SwasColors, SwasFonts } from '@/constants/swas-theme';
import { useHydrated } from '@/hooks/use-hydrated';

export default function MainTabs() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const hydrated = useHydrated();
  const wideLayout = hydrated && width >= 1000;

  return (
    <>
      <StatusBar style="dark" />
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: styles.scene,
          tabBarPosition: wideLayout ? 'left' : 'bottom',
          tabBarLabelPosition: wideLayout ? 'beside-icon' : 'below-icon',
          tabBarActiveTintColor: SwasColors.deepPlum,
          tabBarInactiveTintColor: '#6e5d73',
          tabBarActiveBackgroundColor: '#ecdfef',
          tabBarStyle: [styles.bar, wideLayout ? styles.rail : { height: 64 + insets.bottom }],
          tabBarItemStyle: styles.item,
          tabBarLabelStyle: styles.label,
        }}>
        <Tabs.Screen
          name="index"
          options={{
            title: 'Today',
            tabBarAccessibilityLabel: 'Today',
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons
                aria-hidden
                name={focused ? 'sunny' : 'sunny-outline'}
                color={typeof color === 'string' ? color : SwasColors.plum}
                size={size}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="library"
          options={{
            title: 'Library',
            tabBarAccessibilityLabel: 'Library',
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons
                aria-hidden
                name={focused ? 'book' : 'book-outline'}
                color={typeof color === 'string' ? color : SwasColors.plum}
                size={size}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="progress"
          options={{
            title: 'Progress',
            tabBarAccessibilityLabel: 'Progress',
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons
                aria-hidden
                name={focused ? 'stats-chart' : 'stats-chart-outline'}
                color={typeof color === 'string' ? color : SwasColors.plum}
                size={size}
              />
            ),
          }}
        />
      </Tabs>
    </>
  );
}

const styles = StyleSheet.create({
  scene: { backgroundColor: SwasColors.paper },
  bar: {
    backgroundColor: SwasColors.cream,
    borderColor: SwasColors.lavenderLine,
  },
  rail: {
    width: 162,
    paddingTop: 14,
    paddingHorizontal: 9,
  },
  item: { borderRadius: 12, margin: 3 },
  label: { fontFamily: SwasFonts.strong, fontSize: 13, lineHeight: 17 },
});
