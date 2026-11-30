import { useState } from 'react';
import { Button, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

export default function HomeScreen() {
  const [isBreathing, setIsBreathing] = useState(false);

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView style={styles.content}>
        <ThemedText type="title">Swas</ThemedText>
        <ThemedText style={styles.prompt}>
          {isBreathing ? 'Breathe in gently.' : 'Take a quiet moment to breathe.'}
        </ThemedText>
        <Button
          title={isBreathing ? 'End session' : 'Start breathing'}
          onPress={() => setIsBreathing((active) => !active)}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingHorizontal: 24,
  },
  prompt: { textAlign: 'center' },
});