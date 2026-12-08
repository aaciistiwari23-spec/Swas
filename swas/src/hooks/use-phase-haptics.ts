import * as Haptics from 'expo-haptics';
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';

export function usePhaseHaptics(phaseId: string, enabled: boolean, active: boolean) {
  const lastPhase = useRef<{ id: string; active: boolean } | null>(null);

  useEffect(() => {
    const previous = lastPhase.current;
    lastPhase.current = { id: phaseId, active };

    if (!enabled || !active || AppState.currentState !== 'active') return;
    if (previous && (!previous.active || previous.id === phaseId)) return;
    if (phaseId !== 'inhale' && phaseId !== 'exhale') return;

    const inhale = phaseId === 'inhale';
    if (Platform.OS === 'ios') {
      void Haptics.impactAsync(
        inhale ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Soft,
      ).catch(() => undefined);
    } else if (Platform.OS === 'android') {
      void Haptics.performAndroidHapticsAsync(
        inhale ? Haptics.AndroidHaptics.Context_Click : Haptics.AndroidHaptics.Clock_Tick,
      ).catch(() => undefined);
    }
  }, [active, enabled, phaseId]);
}
