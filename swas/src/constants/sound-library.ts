export type SoundOption = {
  id: string;
  label: string;
  description: string;
  source: number | null;
};

export const BREATH_CUES = [
  { id: 'none', label: 'Off', description: 'Follow the visual cue', source: null },
  { id: 'soft-breath', label: 'Soft breath', description: 'Light, close breathing', source: require('@/assets/audio/soft-breath.wav') },
  { id: 'steady-breath', label: 'Steady breath', description: 'A clearly audible texture', source: require('@/assets/audio/steady-breath.wav') },
  { id: 'warm-breath', label: 'Warm breath', description: 'A lower, breathy texture', source: require('@/assets/audio/warm-breath.wav') },
] as const satisfies readonly SoundOption[];

export const BACKGROUND_TRACKS = [
  { id: 'none', label: 'Off', description: 'No background audio', source: null },
  { id: 'quiet-piano', label: 'Quiet piano', description: 'Meditation Impromptu 02', source: require('@/assets/audio/quiet-piano.mp3') },
  { id: 'floating-cities', label: 'Ambient synth', description: 'Floating Cities', source: require('@/assets/audio/floating-cities.mp3') },
  { id: 'bamboo-flute', label: 'Bamboo flute', description: 'A low flute melody', source: require('@/assets/audio/bamboo-flute.mp3') },
  { id: 'singing-bowl', label: 'Singing bowl', description: 'A sustained ringing tone', source: require('@/assets/audio/singing-bowl.mp3') },
  { id: 'gentle-rain', label: 'Rain', description: 'A steady shower', source: require('@/assets/audio/gentle-rain.mp3') },
  { id: 'woodland-creek', label: 'Woodland creek', description: 'Water flowing over stones', source: require('@/assets/audio/woodland-creek.mp3') },
  { id: 'morning-birds', label: 'Birdsong', description: 'A recording of birds outdoors', source: require('@/assets/audio/morning-birds.mp3') },
  { id: 'space-waves', label: 'Space waves', description: 'Cassini’s magnetic measurements near Saturn’s moon Enceladus, made audible', source: require('@/assets/audio/space-waves.mp3') },
] as const satisfies readonly SoundOption[];

export const ENDING_CHIMES = [
  { id: 'none', label: 'Off', description: 'Finish quietly', source: null },
  { id: 'gong', label: 'Meditation gong', description: 'A low, resonant note', source: require('@/assets/audio/meditation-gong.mp3') },
  { id: 'wind-chime', label: 'Wind chime', description: 'A light cluster of notes', source: require('@/assets/audio/wind-chime.mp3') },
  { id: 'glass-bell', label: 'Glass bell', description: 'A short, bright tap', source: require('@/assets/audio/glass-bell.wav') },
] as const satisfies readonly SoundOption[];

export type BreathCueId = typeof BREATH_CUES[number]['id'];
export type BackgroundTrackId = typeof BACKGROUND_TRACKS[number]['id'];
export type EndingChimeId = typeof ENDING_CHIMES[number]['id'];

export function getBreathCue(id: unknown) {
  return BREATH_CUES.find((cue) => cue.id === id) ?? BREATH_CUES[0];
}

export function getBackgroundTrack(id: unknown) {
  return BACKGROUND_TRACKS.find((track) => track.id === id) ?? BACKGROUND_TRACKS[0];
}

export function getEndingChime(id: unknown) {
  return ENDING_CHIMES.find((chime) => chime.id === id) ?? ENDING_CHIMES[0];
}
