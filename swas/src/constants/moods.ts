export const MOODS = [
  {
    id: 'unwind',
    name: 'Unwind',
    cueStyle: 'bloom',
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
    cueStyle: 'lantern',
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
    cueStyle: 'canopy',
    artwork: require('@/assets/moods/focus.jpg'),
    foreground: require('@/assets/moods/focus-foreground.png'),
    cardPosition: '50%',
    backgroundColor: '#182c26',
    scrim: 'rgba(9, 28, 22, 0.50)',
    accent: '#d7ead1',
    petalStroke: '#ddefd3',
    petalFill: 'rgba(152, 202, 156, 0.54)',
  },
  {
    id: 'drift',
    name: 'Drift',
    cueStyle: 'tide',
    artwork: require('@/assets/moods/drift.jpg'),
    foreground: null,
    cardPosition: '68%',
    backgroundColor: '#183248',
    scrim: 'rgba(8, 30, 54, 0.40)',
    accent: '#c7ebf3',
    petalStroke: '#def5f8',
    petalFill: 'rgba(126, 202, 222, 0.57)',
  },
  {
    id: 'rise',
    name: 'Rise',
    cueStyle: 'orbit',
    artwork: require('@/assets/moods/rise.jpg'),
    foreground: null,
    cardPosition: '58%',
    backgroundColor: '#533032',
    scrim: 'rgba(50, 18, 33, 0.49)',
    accent: '#ffe4bd',
    petalStroke: '#fff0d9',
    petalFill: 'rgba(252, 170, 128, 0.58)',
  },
  {
    id: 'ground',
    name: 'Ground',
    cueStyle: 'ripple',
    artwork: require('@/assets/moods/ground.jpg'),
    foreground: null,
    cardPosition: '68%',
    backgroundColor: '#393b33',
    scrim: 'rgba(27, 29, 24, 0.52)',
    accent: '#e7deb5',
    petalStroke: '#f5ebcb',
    petalFill: 'rgba(211, 197, 135, 0.55)',
  },
] as const;

export type Mood = (typeof MOODS)[number];
export type MoodId = Mood['id'];

export function isMoodId(value: unknown): value is MoodId {
  return MOODS.some(({ id }) => id === value);
}

export function getMood(value: string | string[] | undefined): Mood {
  const id = Array.isArray(value) ? value[0] : value;
  return MOODS.find((mood) => mood.id === id) ?? MOODS[0];
}
