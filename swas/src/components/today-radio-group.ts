import { useRef, type ComponentProps, type ComponentRef, type RefCallback } from 'react';
import { Platform, type Pressable } from 'react-native';

type RadioElement = ComponentRef<typeof Pressable>;

export type RadioKeyboardProps = {
  ref?: RefCallback<RadioElement>;
  tabIndex?: 0 | -1;
  onKeyDown?: ComponentProps<typeof Pressable>['onKeyDown'];
};

const offsets = new Map([
  ['ArrowLeft', -1],
  ['ArrowUp', -1],
  ['ArrowRight', 1],
  ['ArrowDown', 1],
]);

export function useWebRadioGroup<T>(options: readonly T[], selected: T, onSelect: (value: T) => void) {
  const radios = useRef<(RadioElement | null)[]>([]);

  return (index: number): RadioKeyboardProps => {
    if (Platform.OS !== 'web') return {};

    return {
      ref: (element) => { radios.current[index] = element; },
      tabIndex: options[index] === selected ? 0 : -1,
      onKeyDown: (event) => {
        const offset = offsets.get(event.nativeEvent.key);
        if (offset === undefined) return;

        event.preventDefault();
        const next = (index + offset + options.length) % options.length;
        onSelect(options[next]);
        radios.current[next]?.focus();
      },
    };
  };
}
