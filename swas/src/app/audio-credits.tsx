import { Link, Stack, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SwasColors, SwasFonts } from '@/constants/swas-theme';

const attribution = 'https://creativecommons.org/licenses/by/4.0/';
const cc0 = 'https://creativecommons.org/publicdomain/zero/1.0/';
const commons = 'https://commons.wikimedia.org/wiki/File:';

type Credit = {
  title: string;
  original: string;
  author: string;
  source: `https://${string}`;
  license?: `https://${string}`;
  licenseLabel?: string;
  edit: string;
};

const credits: { section: string; items: Credit[] }[] = [
  {
    section: 'Breathing cues',
    items: [
      { title: 'Soft breath', original: 'Slow Breathing Woman.wav', author: 'helenavelikaja', source: 'https://freesound.org/people/helenavelikaja/sounds/485402/', license: cc0, edit: 'Excerpt filtered, level-adjusted, and looped.' },
      { title: 'Steady breath', original: 'Breathing man', author: 'hugh', source: `${commons}Breathing_man.ogg`, edit: 'Excerpt filtered, level-adjusted, and looped.' },
      { title: 'Warm breath', original: 'Male Inhale And Sigh', author: 'IENBA', source: 'https://freesound.org/people/IENBA/sounds/850702/', license: cc0, edit: 'Excerpt filtered, level-adjusted, and looped.' },
    ],
  },
  {
    section: 'Background sounds',
    items: [
      { title: 'Quiet piano', original: 'Meditation Impromptu 02', author: 'Kevin MacLeod (incompetech.com)', source: 'https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100162', license: attribution, edit: 'Re-encoded and faded at each end.' },
      { title: 'Ambient synth', original: 'Floating Cities', author: 'Kevin MacLeod (incompetech.com)', source: 'https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600018', license: attribution, edit: 'Re-encoded and faded at each end.' },
      { title: 'Bamboo flute', original: 'Native American Style Flute Bamboo Low A3 Riff', author: 'Wood_Flutes', source: 'https://freesound.org/people/Wood_Flutes/sounds/265867/', license: cc0, edit: 'Excerpt filtered, faded, level-adjusted, and re-encoded.' },
      { title: 'Singing bowl', original: 'Singing Bowl, long without reverb', author: 'hollandm', source: 'https://freesound.org/people/hollandm/sounds/573805/', license: cc0, edit: 'Excerpt filtered, faded, level-adjusted, and re-encoded.' },
      { title: 'Rain', original: 'Rain (1)', author: 'Ezwa', source: `${commons}Rain_(1).ogg`, edit: 'Excerpt re-encoded, filtered, level-adjusted, and looped.' },
      { title: 'Woodland creek', original: 'Forest lawn creek', author: 'Dsw4', source: `${commons}Forest_lawn_creek.ogg`, edit: 'Excerpt re-encoded, filtered, level-adjusted, and looped.' },
      { title: 'Birdsong', original: 'Birdsong mild sunny day', author: 'Stephan', source: `${commons}Birdsong_mild_sunny_day.ogg`, edit: 'Excerpt re-encoded, filtered, level-adjusted, and looped.' },
      { title: 'Space waves', original: 'Sounds of Enceladus', author: 'NASA/JPL', source: 'https://science.nasa.gov/photojournal/sounds-of-enceladus/', license: 'https://www.nasa.gov/nasa-brand-center/images-and-media/', licenseLabel: 'NASA media guidelines', edit: 'Audio derived from Cassini magnetometer data. Excerpt filtered, softened, and looped for Swas.' },
    ],
  },
  {
    section: 'Meditation and chimes',
    items: [
      { title: 'Mindfulness of the breath', original: '5 Minute Mindfulness Meditation – with short intro and conclusion', author: 'Venerable Lozang Yonten', source: 'https://archive.org/details/5MinuteMindfulnessMeditation-WithShortIntroAndConclusion', license: cc0, edit: 'Voice recording re-encoded and lightly filtered.' },
      { title: 'Holding space for someone', original: '6 Minute Meditation: Hold a Space for Someone Else', author: 'Andrea Catherine', source: 'https://archive.org/details/6MinuteMeditationToHoldASpaceForSomeoneElse7241710.09AM', license: cc0, edit: 'Voice recording re-encoded and lightly filtered.' },
      { title: 'Meditation gong', original: 'Meditation Gong', author: 'Marble Toast', source: `${commons}Meditation_Gong.ogg`, license: cc0, edit: 'Re-encoded and level-adjusted.' },
      { title: 'Wind chime', original: 'Windglockenspiel.Koshi', author: 'Membeth', source: `${commons}Windglockenspiel.Koshi.ogg`, license: cc0, edit: 'Excerpt re-encoded, faded, and level-adjusted.' },
      { title: 'Glass bell', original: 'GLASS BELL TAPPING SOUND', author: 'Muldoonsamuel55', source: `${commons}GLASS_BELL_TAPPING_SOUND.wav`, license: cc0, edit: 'Re-encoded, faded, and level-adjusted.' },
    ],
  },
];

export default function AudioCredits() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.screen}>
      <Stack.Screen options={{ title: 'Audio credits · Swas' }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.dismissTo('/library')} style={styles.back}>
            <Text style={styles.link}>Back</Text>
          </Pressable>
          <Text accessibilityRole="header" style={styles.title}>Audio credits</Text>
          {credits.map(({ section, items }) => (
            <View key={section} style={styles.section}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>{section}</Text>
              {items.map(({ title, original, author, source, license, licenseLabel, edit }) => (
                <View key={title} style={styles.credit}>
                  <Text style={styles.track}>{title}</Text>
                  <Text style={styles.detail}>{author} · {original}</Text>
                  <Text style={styles.detail}>{edit}</Text>
                  <View style={styles.links}>
                    <Link href={source} target="_blank" accessibilityLabel={`Source for ${title}`} style={styles.link}>Source</Link>
                    {license ? (
                      <Link href={license} target="_blank" accessibilityLabel={`Licence for ${title}`} style={styles.link}>
                        {licenseLabel ?? (license === attribution ? 'CC BY 4.0' : 'CC0 1.0')}
                      </Link>
                    ) : <Text style={styles.detail}>Public domain</Text>}
                  </View>
                </View>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: SwasColors.paper },
  scroll: { paddingHorizontal: 20, paddingVertical: 16, alignItems: 'center' },
  content: { width: '100%', maxWidth: 650, gap: 18 },
  back: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingRight: 14 },
  title: { fontFamily: SwasFonts.display, fontSize: 45, color: SwasColors.ink },
  section: { gap: 8 },
  sectionTitle: { fontFamily: SwasFonts.display, fontSize: 30, color: SwasColors.ink },
  credit: { padding: 14, borderColor: SwasColors.lavenderLine, borderWidth: 1, borderRadius: 12, gap: 5, backgroundColor: SwasColors.cream },
  track: { fontFamily: SwasFonts.strong, fontSize: 16, color: SwasColors.ink },
  detail: { fontFamily: SwasFonts.body, fontSize: 14, color: SwasColors.ink },
  links: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 16 },
  link: { fontFamily: SwasFonts.strong, fontSize: 15, color: SwasColors.plum, textDecorationLine: 'underline', paddingVertical: 8 },
});
