import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold';
import { InstrumentSerif_400Regular } from '@expo-google-fonts/instrument-serif/400Regular';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { SwasColors, SwasFonts } from '@/constants/swas-theme';

void SplashScreen.preventAutoHideAsync();

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: SwasColors.paper,
    card: SwasColors.paper,
    primary: SwasColors.plum,
    text: SwasColors.ink,
  },
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    [SwasFonts.display]: InstrumentSerif_400Regular,
    [SwasFonts.body]: DMSans_400Regular,
    [SwasFonts.strong]: DMSans_600SemiBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hide();
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <ThemeProvider value={theme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" options={{ title: 'Swas' }} />
        <Stack.Screen
          name="session"
          options={{ title: 'Breathing · Swas', contentStyle: { backgroundColor: SwasColors.deepPlum } }}
        />
      </Stack>
    </ThemeProvider>
  );
}
