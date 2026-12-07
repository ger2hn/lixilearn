import { Audio } from 'expo-av';
import { Platform } from 'react-native';

export async function playPronunciation(uri: string) {
  if (Platform.OS === 'web') return;
  const { sound } = await Audio.Sound.createAsync({
    uri: uri
  });
  await sound.playAsync();
}
