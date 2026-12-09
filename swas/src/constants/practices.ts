import type { BreathingSettings } from '@/constants/breathing-session';
import type { MoodId } from '@/constants/moods';

export type PracticeGoal = 'rest' | 'reset' | 'focus';

type PracticeDetails = {
  id: string;
  title: string;
  description: string;
  mood: MoodId;
  durationMinutes: number;
  goal: PracticeGoal;
};

export type Practice = PracticeDetails & (
  | { kind: 'breathing'; settings: BreathingSettings }
  | {
    kind: 'mindfulness';
    steps: { label: string; cue: string }[];
    quiet?: true;
    recording?: { source: number; narrator: string; durationSeconds?: number };
  }
);

export const PRACTICES: readonly Practice[] = [
  {
    id: 'arrive-here',
    title: 'Arrive here',
    description: 'A brief pause to feel where you are and choose what comes next.',
    mood: 'reset',
    durationMinutes: 3,
    goal: 'reset',
    kind: 'mindfulness',
    steps: [
      { label: 'Feel supported', cue: 'Notice where your feet rest or where your seat supports you. Let your weight settle there.' },
      { label: 'Listen and notice', cue: 'Listen for one sound nearby and one farther away. Notice when each sound changes or fades.' },
      { label: 'Look ahead', cue: 'Let your eyes rest on something near you. Choose one small thing you’d like to do when this pause ends.' },
    ],
  },
  {
    id: 'quiet-meditation',
    title: 'Quiet meditation',
    description: 'Set your own duration, start with music if you like, and choose a closing chime.',
    mood: 'drift',
    durationMinutes: 5,
    goal: 'rest',
    kind: 'mindfulness',
    quiet: true,
    steps: [],
  },
  {
    id: 'mindfulness-of-the-breath',
    title: 'Mindfulness of the breath',
    description: 'A spoken introduction, a short practice of noticing the breath, and a closing reflection.',
    mood: 'ground',
    durationMinutes: 12,
    goal: 'focus',
    kind: 'mindfulness',
    recording: {
      source: require('@/assets/audio/mindful-breath-guide.mp3'),
      narrator: 'Venerable Lozang Yonten',
      durationSeconds: 742,
    },
    steps: [
      { label: 'Get comfortable', cue: 'Find a position you can settle into, and check that you can hear the audio clearly.' },
      { label: 'Let the breath be natural', cue: 'Once you start, close your eyes if you like and follow the voice. Let your breath move at its own pace.' },
    ],
  },
  {
    id: 'holding-space',
    title: 'Holding space for someone',
    description: 'An audio-guided meditation on bringing someone to mind with care.',
    mood: 'unwind',
    durationMinutes: 6,
    goal: 'rest',
    kind: 'mindfulness',
    recording: {
      source: require('@/assets/audio/holding-space-guide.mp3'),
      narrator: 'Andrea Catherine',
      durationSeconds: 381,
    },
    steps: [
      { label: 'Choose a person', cue: 'You can have someone in mind before you start, or let someone come to mind as you listen.' },
    ],
  },
  {
    id: 'evening-exhale',
    title: 'Evening exhale',
    description: 'An unhurried rhythm with a little extra time to breathe out.',
    mood: 'unwind',
    durationMinutes: 5,
    goal: 'rest',
    kind: 'breathing',
    settings: { sessionMinutes: 5, inhaleSeconds: 4, holdAfterInhaleSeconds: 0, exhaleSeconds: 6, holdAfterExhaleSeconds: 0 },
  },
  {
    id: 'steady-rhythm',
    title: 'Steady rhythm',
    description: 'Even breaths to give your attention one simple place to rest.',
    mood: 'focus',
    durationMinutes: 4,
    goal: 'focus',
    kind: 'breathing',
    settings: { sessionMinutes: 4, inhaleSeconds: 4, holdAfterInhaleSeconds: 0, exhaleSeconds: 4, holdAfterExhaleSeconds: 0 },
  },
  {
    id: 'let-the-day-settle',
    title: 'Let the day settle',
    description: 'Move your attention through the body at the end of the day.',
    mood: 'unwind',
    durationMinutes: 4,
    goal: 'rest',
    kind: 'mindfulness',
    steps: [
      { label: 'Rest your hands', cue: 'Place your hands wherever they feel comfortable. Notice their weight and the temperature of what they touch.' },
      { label: 'Notice your shoulders', cue: 'Bring your attention to the tops of your shoulders. Let them move a little if that feels good.' },
      { label: 'Feel your face', cue: 'Notice your jaw, your eyes, and the space between your eyebrows. Allow your expression to settle.' },
      { label: 'Leave a little space', cue: 'Feel your body resting here as a whole. Set aside one thing that can wait until tomorrow.' },
    ],
  },
  {
    id: 'one-minute-pause',
    title: 'One-minute pause',
    description: 'A simple breathing break between parts of your day.',
    mood: 'reset',
    durationMinutes: 1,
    goal: 'reset',
    kind: 'breathing',
    settings: { sessionMinutes: 1, inhaleSeconds: 3, holdAfterInhaleSeconds: 0, exhaleSeconds: 4, holdAfterExhaleSeconds: 0 },
  },
  {
    id: 'follow-a-sound',
    title: 'Follow a sound',
    description: 'Use the sounds around you as a gentle point of attention.',
    mood: 'focus',
    durationMinutes: 3,
    goal: 'focus',
    kind: 'mindfulness',
    steps: [
      { label: 'Listen openly', cue: 'Notice any sound you can hear, or a sensation you can feel. Let your attention rest there for a moment.' },
      { label: 'Notice the changes', cue: 'See if the sound or sensation stays steady, pulses, or fades. When attention wanders, gently return to it.' },
      { label: 'Widen your attention', cue: 'Take in more of what’s around you. Notice how the sound or sensation fits into the rest of the room.' },
    ],
  },
  {
    id: 'five-small-notices',
    title: 'Five small notices',
    description: 'Take a slower look at an ordinary moment through your senses.',
    mood: 'reset',
    durationMinutes: 5,
    goal: 'reset',
    kind: 'mindfulness',
    steps: [
      { label: 'Notice a color', cue: 'Find a color near you and let your eyes rest on its lighter and darker parts. You can also bring a familiar color to mind.' },
      { label: 'Notice a texture', cue: 'Feel a surface you’re already touching. Pay attention to whether it feels smooth, soft, cool, or something else.' },
      { label: 'Notice a sound', cue: 'Listen to what arrives naturally. If it’s quiet, notice what the quiet feels like to you.' },
      { label: 'Notice the air', cue: 'Feel the air on your skin. You might also notice a scent, a taste, or a change in temperature.' },
      { label: 'Notice what stayed', cue: 'Of everything you noticed, choose one detail to carry into the next part of your day.' },
    ],
  },
  {
    id: 'before-the-next-task',
    title: 'Before the next task',
    description: 'Clear a little space to begin one thing with your full attention.',
    mood: 'focus',
    durationMinutes: 2,
    goal: 'focus',
    kind: 'mindfulness',
    steps: [
      { label: 'Set down the last task', cue: 'Think of what you were just doing. If something still needs you, give yourself a short reminder and then let it wait.' },
      { label: 'Choose a first step', cue: 'Picture the next thing you want to do. Find one small action that would make a good beginning.' },
    ],
  },
  {
    id: 'room-to-rest',
    title: 'Room to rest',
    description: 'Ease into a slower pace with a brief pause after each breath in.',
    mood: 'unwind',
    durationMinutes: 4,
    goal: 'rest',
    kind: 'breathing',
    settings: { sessionMinutes: 4, inhaleSeconds: 4, holdAfterInhaleSeconds: 2, exhaleSeconds: 6, holdAfterExhaleSeconds: 0 },
  },
  {
    id: 'yours-to-choose',
    title: 'Yours to choose',
    description: 'A short reflection on what you can influence and what you can let be.',
    mood: 'focus',
    durationMinutes: 3,
    goal: 'focus',
    kind: 'mindfulness',
    steps: [
      { label: 'Name what is here', cue: 'Think of one situation you’re carrying. Describe it to yourself in one plain sentence.' },
      { label: 'Find what you can choose', cue: 'Notice one part of the situation you can influence through your own words or actions.' },
      { label: 'Take one small action', cue: 'Pick one action you can take today. Let the rest of the situation sit for a moment.' },
    ],
  },
  {
    id: 'moonlit-tide',
    title: 'Moonlit tide',
    description: 'Follow an easy exhale with the movement of a moonlit shoreline.',
    mood: 'drift',
    durationMinutes: 3,
    goal: 'rest',
    kind: 'breathing',
    settings: { sessionMinutes: 3, inhaleSeconds: 4, holdAfterInhaleSeconds: 0, exhaleSeconds: 5, holdAfterExhaleSeconds: 0 },
  },
  {
    id: 'thoughts-like-waves',
    title: 'Thoughts like waves',
    description: 'Watch one thought come and go, then return to a steady point of attention.',
    mood: 'drift',
    durationMinutes: 3,
    goal: 'rest',
    kind: 'mindfulness',
    steps: [
      { label: 'Choose an anchor', cue: 'Feel the surface beneath your hands or look at one quiet detail in the room. Give yourself a few moments there.' },
      { label: 'Notice a thought', cue: 'When a thought appears, silently call it a thought. See what happens if you let it pass without following the story.' },
      { label: 'Return to what is here', cue: 'Come back to your anchor. Each time your attention wanders, you have another chance to return.' },
    ],
  },
  {
    id: 'first-light',
    title: 'First light',
    description: 'Begin with a steady rhythm and a little time to notice the breath.',
    mood: 'rise',
    durationMinutes: 2,
    goal: 'reset',
    kind: 'breathing',
    settings: { sessionMinutes: 2, inhaleSeconds: 3, holdAfterInhaleSeconds: 1, exhaleSeconds: 4, holdAfterExhaleSeconds: 0 },
  },
  {
    id: 'one-good-intention',
    title: 'One good intention',
    description: 'Choose one way you would like to show up today and give it a first step.',
    mood: 'rise',
    durationMinutes: 2,
    goal: 'focus',
    kind: 'mindfulness',
    steps: [
      { label: 'Choose a quality', cue: 'Think of one quality you would like to bring to the next part of your day. Patience and curiosity are good places to start.' },
      { label: 'Picture one moment', cue: 'Imagine one realistic moment where you could practice that quality. Decide what you would say or do first.' },
    ],
  },
  {
    id: 'creek-rhythm',
    title: 'Creek rhythm',
    description: 'An even rhythm with a small pause after each breath out.',
    mood: 'ground',
    durationMinutes: 3,
    goal: 'focus',
    kind: 'breathing',
    settings: { sessionMinutes: 3, inhaleSeconds: 4, holdAfterInhaleSeconds: 0, exhaleSeconds: 4, holdAfterExhaleSeconds: 1 },
  },
  {
    id: 'feel-the-ground',
    title: 'Feel the ground',
    description: 'Bring your attention back to the places that support your body.',
    mood: 'ground',
    durationMinutes: 3,
    goal: 'reset',
    kind: 'mindfulness',
    steps: [
      { label: 'Find a place of contact', cue: 'Notice where your body meets the floor, chair, or whatever is supporting you. Let your attention rest on one spot.' },
      { label: 'Notice small changes', cue: 'If you like, shift your weight a little. See where the pressure becomes lighter or firmer.' },
      { label: 'Make room for the rest', cue: 'Keep that point of contact in mind while you notice a sound or color around you. Take one last moment here before you move on.' },
    ],
  },
];

export function getPractice(id: string | string[] | undefined): Practice | undefined {
  const practiceId = Array.isArray(id) ? id[0] : id;
  return PRACTICES.find((practice) => practice.id === practiceId);
}
