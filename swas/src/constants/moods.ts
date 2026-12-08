export const MOODS = [
  {
    id: 'unwind',
    name: 'Unwind',
    artwork: require('@/assets/moods/unwind-floral.jpg'),
    foreground: require('@/assets/moods/unwind-foreground.png'),
    cardPosition: '58%',
    backgroundColor: '#27163b',
    scrim: 'rgba(26, 12, 43, 0.32)',
    accent: '#e9c8f5',
    petalStroke: '#efd8fa',
    petalFill: 'rgba(208, 148, 225, 0.54)',
  },
  {
    id: 'reset',
    name: 'Reset',
    artwork: require('@/assets/moods/reset.jpg'),
    foreground: require('@/assets/moods/reset-foreground.png'),
    cardPosition: '58%',
    backgroundColor: '#574032',
    scrim: 'rgba(39, 25, 25, 0.55)',
    accent: '#ffe1bb',
    petalStroke: '#fff0d3',
    petalFill: 'rgba(251, 192, 128, 0.54)',
  },
  {
    id: 'focus',
    name: 'Focus',
    artwork: require('@/assets/moods/focus.jpg'),
    foreground: require('@/assets/moods/focus-foreground.png'),
    cardPosition: '50%',
    backgroundColor: '#182c26',
    scrim: 'rgba(9, 28, 22, 0.50)',
    accent: '#d7ead1',
    petalStroke: '#ddefd3',
    petalFill: 'rgba(152, 202, 156, 0.54)',
  },
] as const;

export type Mood = (typeof MOODS)[number];
export type MoodId = Mood['id'];

export function getMood(value: string | string[] | undefined): Mood {
  const id = Array.isArray(value) ? value[0] : value;
  return MOODS.find((mood) => mood.id === id) ?? MOODS[0];
}
